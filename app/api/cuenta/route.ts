import { NextResponse } from 'next/server';
import { exigirSesion, ruta, usuarioDe } from '@/lib/servidor/api';
import { consultar } from '@/lib/servidor/bd';
import { cerrarSesion } from '@/lib/servidor/sesion';

export const GET = ruta(async (request) => {
  const usuario = await usuarioDe(request);
  return NextResponse.json({ nombre: usuario?.nombre ?? null }, { headers: { 'Cache-Control': 'no-store' } });
});

/** Elimina la cuenta con todos sus proyectos y sesiones. */
export const DELETE = ruta(async (request) => {
  const { id } = await exigirSesion(request);
  await consultar('DELETE FROM usuarios WHERE id = $1', [id]);
  return cerrarSesion(NextResponse.json({}), undefined);
});
