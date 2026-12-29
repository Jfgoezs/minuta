import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';

const derivar = promisify<string, Buffer, number, Buffer>(scrypt);
const LARGO = 64;

export async function cifrarClave(clave: string): Promise<string> {
  const sal = randomBytes(16);
  return `${sal.toString('hex')}:${(await derivar(clave, sal, LARGO)).toString('hex')}`;
}

/** Sin clave guardada también hace el cálculo: así el tiempo de respuesta no revela si el correo existe. */
export async function verificarClave(clave: string, guardada: string | undefined): Promise<boolean> {
  const [sal, hash] = (guardada ?? `${'0'.repeat(32)}:${'0'.repeat(LARGO * 2)}`).split(':');
  const calculado = await derivar(clave, Buffer.from(sal, 'hex'), LARGO);
  return timingSafeEqual(calculado, Buffer.from(hash, 'hex')) && guardada !== undefined;
}
