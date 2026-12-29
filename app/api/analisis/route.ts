import { NextResponse } from 'next/server';
import { exigirSesion, leerCuerpo, ruta } from '@/lib/servidor/api';
import { crearProyecto } from '@/lib/servidor/proyectos';
import { esquemaAnalisis } from '@/lib/validacion';

/** Guarda en la cuenta un análisis hecho antes de iniciar sesión. */
export const POST = ruta(async (request) => {
  const { id: usuarioId } = await exigirSesion(request);
  const id = await crearProyecto(usuarioId, await leerCuerpo(request, esquemaAnalisis));
  return NextResponse.json({ id }, { status: 201 });
});
