import { createHash, randomBytes } from 'node:crypto';
import type { NextResponse } from 'next/server';
import { consultar } from './bd';

export const COOKIE = 'minuta_sesion';
const DIAS = 30;

export type Usuario = { id: string; nombre: string; correo: string };

const huella = (token: string) => createHash('sha256').update(token).digest('hex');

const opciones = (expires: Date) =>
  ({ httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', expires }) as const;

export async function abrirSesion<T extends NextResponse>(respuesta: T, usuarioId: string): Promise<T> {
  const token = randomBytes(32).toString('base64url');
  const vence = new Date(Date.now() + DIAS * 24 * 60 * 60 * 1000);
  await consultar('INSERT INTO sesiones (huella, usuario_id, vence) VALUES ($1, $2, $3)', [huella(token), usuarioId, vence]);
  respuesta.cookies.set(COOKIE, token, opciones(vence));
  return respuesta;
}

export async function cerrarSesion<T extends NextResponse>(respuesta: T, token: string | undefined): Promise<T> {
  if (token) await consultar('DELETE FROM sesiones WHERE huella = $1', [huella(token)]);
  respuesta.cookies.set(COOKIE, '', opciones(new Date(0)));
  return respuesta;
}

export async function usuarioDeToken(token: string | undefined): Promise<Usuario | null> {
  if (!token) return null;
  const [usuario] = await consultar<Usuario>(
    `SELECT u.id, u.nombre, u.correo FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.huella = $1 AND s.vence > now()`,
    [huella(token)]
  );
  return usuario ?? null;
}
