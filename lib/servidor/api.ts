import { type NextRequest, NextResponse } from 'next/server';
import type { z } from 'zod';
import { COOKIE, type Usuario, usuarioDeToken } from './sesion';

export class ErrorApi extends Error {
  constructor(
    readonly estado: number,
    mensaje: string
  ) {
    super(mensaje);
  }
}

/** Responde los errores previstos con su mensaje y los demás sin mostrar detalles internos. */
export const ruta =
  <C>(accion: (request: NextRequest, contexto: C) => Promise<Response>) =>
  async (request: NextRequest, contexto: C): Promise<Response> => {
    try {
      return await accion(request, contexto);
    } catch (error) {
      if (error instanceof ErrorApi) return NextResponse.json({ mensaje: error.message }, { status: error.estado });
      console.error(`${request.method} ${request.nextUrl.pathname}:`, error);
      return NextResponse.json({ mensaje: 'Ocurrió un error inesperado. Intenta de nuevo.' }, { status: 500 });
    }
  };

const MAXIMO_CUERPO = 2_000_000;

export async function leerCuerpo<T>(request: NextRequest, esquema: z.ZodType<T>): Promise<T> {
  const texto = await request.text();
  if (texto.length > MAXIMO_CUERPO) throw new ErrorApi(413, 'El contenido es demasiado grande.');
  let datos: unknown = null;
  try {
    datos = JSON.parse(texto);
  } catch {
    // Un cuerpo que no es JSON falla en la validación de abajo
  }
  const resultado = esquema.safeParse(datos);
  if (!resultado.success) throw new ErrorApi(400, resultado.error.issues[0].message);
  return resultado.data;
}

export const usuarioDe = (request: NextRequest) => usuarioDeToken(request.cookies.get(COOKIE)?.value);

export async function exigirSesion(request: NextRequest): Promise<Usuario> {
  const usuario = await usuarioDe(request);
  if (!usuario) throw new ErrorApi(401, 'Inicia sesión para continuar.');
  return usuario;
}
