import { NextResponse } from 'next/server';
import { ruta } from '@/lib/servidor/api';
import { cerrarSesion, COOKIE } from '@/lib/servidor/sesion';

export const POST = ruta((request) => cerrarSesion(NextResponse.json({}), request.cookies.get(COOKIE)?.value));
