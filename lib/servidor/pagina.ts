import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { COOKIE, usuarioDeToken } from './sesion';

export const usuarioActual = async () => usuarioDeToken((await cookies()).get(COOKIE)?.value);

export async function exigirUsuario() {
  return (await usuarioActual()) ?? redirect('/ingresar');
}
