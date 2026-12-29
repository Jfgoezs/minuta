import { NextResponse } from 'next/server';
import { ErrorApi, ruta } from '@/lib/servidor/api';
import { consultar } from '@/lib/servidor/bd';

/** Borra sesiones y límites vencidos. La llama a diario el cron de Vercel. */
export const GET = ruta(async (request) => {
  const secreto = process.env.CRON_SECRET;
  if (!secreto || request.headers.get('authorization') !== `Bearer ${secreto}`) throw new ErrorApi(401, 'No autorizado.');
  const sesiones = await consultar('DELETE FROM sesiones WHERE vence <= now() RETURNING 1');
  const limites = await consultar('DELETE FROM limites WHERE vence <= now() RETURNING 1');
  return NextResponse.json({ sesiones: sesiones.length, limites: limites.length });
});
