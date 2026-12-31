import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';
import { conRespaldo, ErrorModelo, type Modelo } from './modelo';

// Un paso normal tarda unos 20 s; esperar más solo retrasa el reintento
const ESPERA_MS = 45_000;
const MODELOS = 'gemini-helium,gemini-4-hydrogen';

const esperar = (ms: number) => new Promise((resolver) => setTimeout(resolver, ms));

function traducir(error: unknown): ErrorModelo {
  if (error instanceof ErrorModelo) return error;
  const { status, statusCode } = error as { status?: number; statusCode?: number };
  const codigo = status ?? statusCode;
  if (codigo === 429) return new ErrorModelo('cuota', 'Se alcanzó el límite gratuito de la IA. Intenta más tarde.', { cause: error });
  if (codigo === 400 || codigo === 401 || codigo === 403) {
    return new ErrorModelo('clave', 'Gemini rechazó la petición. Revisa la clave y el modelo.', { cause: error });
  }
  return new ErrorModelo('servicio', `La IA no está disponible en este momento (${codigo ?? 'sin respuesta'}).`, { cause: error });
}

/** `modelos`: nombres separados por comas, en orden de preferencia. */
export function crearGemini(apiKey: string, modelos = MODELOS, intentos = 2): Modelo {
  if (!apiKey) throw new ErrorModelo('clave', 'Falta GEMINI_API_KEY en .env.local');
  const cliente = new GoogleGenAI({ apiKey });
  return conRespaldo(modelos.split(',').map((model) => crearUno(cliente, model.trim(), intentos)));
}

function crearUno(cliente: GoogleGenAI, model: string, intentos: number): Modelo {
  return async ({ instrucciones, entrada, esquema }) => {
    let ultimo: ErrorModelo | undefined;
    for (let intento = 0; intento < intentos; intento++) {
      if (intento > 0) {
        console.warn(`${model}: reintento ${intento} (${ultimo?.motivo})`);
        await esperar(2_000 * 2 ** intento);
      }
      try {
        const respuesta = await cliente.interactions.create(
          {
            model,
            system_instruction: instrucciones,
            input: entrada,
            response_format: { type: 'text', mime_type: 'application/json', schema: z.toJSONSchema(esquema) },
            generation_config: { thinking_level: 'low' },
            // Por defecto Google guarda cada petición; aquí no se guarda
            store: false,
          },
          { timeout: ESPERA_MS, maxRetries: 0 }
        );
        const datos = esquema.safeParse(JSON.parse(respuesta.output_text ?? ''));
        if (datos.success) return { datos: datos.data, tokens: respuesta.usage?.total_tokens ?? 0 };
        ultimo = new ErrorModelo('respuesta', 'La IA respondió con un formato inesperado.', { cause: datos.error });
      } catch (error) {
        ultimo =
          error instanceof SyntaxError
            ? new ErrorModelo('respuesta', 'La IA respondió con un formato inesperado.', { cause: error })
            : traducir(error);
        // Reintentar no arregla una clave mala ni una cuota agotada
        if (ultimo.motivo === 'cuota') console.warn(`${model}: límite alcanzado`);
        if (ultimo.motivo === 'clave' || ultimo.motivo === 'cuota') throw ultimo;
      }
    }
    throw ultimo;
  };
}
