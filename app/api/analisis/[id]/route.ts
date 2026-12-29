import { NextResponse } from 'next/server';
import { exigirSesion, leerCuerpo, ruta } from '@/lib/servidor/api';
import { editarProyecto, eliminarProyecto } from '@/lib/servidor/proyectos';
import { esquemaAnalisis } from '@/lib/validacion';

type Contexto = { params: Promise<{ id: string }> };

/** Guarda la versión editada. Con null vuelve a la original. */
export const PUT = ruta<Contexto>(async (request, { params }) => {
  const usuario = await exigirSesion(request);
  await editarProyecto(usuario.id, (await params).id, await leerCuerpo(request, esquemaAnalisis.nullable()));
  return NextResponse.json({});
});

export const DELETE = ruta<Contexto>(async (request, { params }) => {
  const usuario = await exigirSesion(request);
  await eliminarProyecto(usuario.id, (await params).id);
  return NextResponse.json({});
});
