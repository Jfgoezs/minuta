import { z } from 'zod';
import { analizar, ErrorEntrada, validarEntrada } from '@/lib/analizar';
import { crearGemini } from '@/lib/gemini';
import type { Mensaje } from '@/lib/mensajes';
import { ErrorModelo } from '@/lib/modelo';
import { ErrorApi, leerCuerpo, ruta, usuarioDe } from '@/lib/servidor/api';
import { apartarAnalisis, ipDe } from '@/lib/servidor/limite';
import { crearProyecto } from '@/lib/servidor/proyectos';

export const maxDuration = 300;

const esquema = z.object({ texto: z.string() }, 'Envía el texto de una reunión.');

function explicar(error: unknown): string {
  console.error(error);
  return error instanceof ErrorModelo && error.motivo === 'cuota'
    ? 'La IA gratuita llegó a su límite por ahora. Intenta más tarde o abre un ejemplo.'
    : 'La IA no respondió. Tu texto sigue aquí: intenta de nuevo en unos minutos.';
}

export const POST = ruta(async (request) => {
  const { texto } = await leerCuerpo(request, esquema);
  try {
    validarEntrada(texto);
  } catch (error) {
    if (error instanceof ErrorEntrada) throw new ErrorApi(400, error.message);
    throw error;
  }
  const usuario = await usuarioDe(request);
  const reponer = await apartarAnalisis(ipDe(request), usuario?.id);

  const codificador = new TextEncoder();
  const flujo = new ReadableStream<Uint8Array>({
    async start(control) {
      const enviar = (mensaje: Mensaje) => {
        // Si la persona cerró la página, ya no hay a quién enviarle
        if (!request.signal.aborted) control.enqueue(codificador.encode(`${JSON.stringify(mensaje)}\n`));
      };
      try {
        const modelo = crearGemini(process.env.GEMINI_API_KEY ?? '', process.env.GEMINI_MODELOS || undefined);
        const analisis = await analizar(texto, modelo, (avance) => enviar({ tipo: 'avance', ...avance }));
        // Si no se puede guardar en la cuenta, el análisis llega igual y queda en el navegador
        const id = usuario
          ? await crearProyecto(usuario.id, analisis).catch((error) => {
              console.error(error);
              return null;
            })
          : null;
        enviar({ tipo: 'listo', analisis, id });
      } catch (error) {
        if (error instanceof ErrorModelo) await reponer().catch(console.error);
        enviar({ tipo: 'error', mensaje: explicar(error) });
      }
      if (!request.signal.aborted) control.close();
    },
  });
  return new Response(flujo, {
    headers: { 'Content-Type': 'application/x-ndjson; charset=utf-8', 'Cache-Control': 'no-store' },
  });
});
