import { NextResponse } from 'next/server';
import { ErrorApi, leerCuerpo, ruta } from '@/lib/servidor/api';
import { consultar } from '@/lib/servidor/bd';
import { cifrarClave } from '@/lib/servidor/clave';
import { ipDe, limitar } from '@/lib/servidor/limite';
import { abrirSesion } from '@/lib/servidor/sesion';
import { esquemaRegistro } from '@/lib/validacion';

export const POST = ruta(async (request) => {
  const { nombre, correo, clave } = await leerCuerpo(request, esquemaRegistro);
  await limitar(`registro:${ipDe(request)}`, 5, 60);
  const [usuario] = await consultar<{ id: string }>(
    'INSERT INTO usuarios (nombre, correo, clave) VALUES ($1, $2, $3) ON CONFLICT (correo) DO NOTHING RETURNING id',
    [nombre, correo, await cifrarClave(clave)]
  );
  if (!usuario) throw new ErrorApi(409, 'Ya hay una cuenta con ese correo. Inicia sesión.');
  return abrirSesion(NextResponse.json({ nombre }, { status: 201 }), usuario.id);
});
