import { NextResponse } from 'next/server';
import { ErrorApi, leerCuerpo, ruta } from '@/lib/servidor/api';
import { consultar } from '@/lib/servidor/bd';
import { verificarClave } from '@/lib/servidor/clave';
import { ipDe, limitar } from '@/lib/servidor/limite';
import { abrirSesion } from '@/lib/servidor/sesion';
import { esquemaIngreso } from '@/lib/validacion';

export const POST = ruta(async (request) => {
  const { correo, clave } = await leerCuerpo(request, esquemaIngreso);
  await limitar(`ingreso:${ipDe(request)}`, 20, 15);
  await limitar(`ingreso:${correo}`, 10, 15);
  const [usuario] = await consultar<{ id: string; nombre: string; clave: string }>(
    'SELECT id, nombre, clave FROM usuarios WHERE correo = $1',
    [correo]
  );
  if (!(await verificarClave(clave, usuario?.clave))) throw new ErrorApi(401, 'Correo o contraseña incorrectos.');
  return abrirSesion(NextResponse.json({ nombre: usuario.nombre }), usuario.id);
});
