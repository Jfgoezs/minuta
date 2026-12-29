import type { NextRequest } from 'next/server';
import { ErrorApi } from './api';
import { consultar } from './bd';

const DIA = 24 * 60;

// Vercel escribe esta cabecera: el visitante no la puede falsificar allí
export const ipDe = (request: NextRequest) => request.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';

/** Suma un uso en una sola sentencia, para que dos solicitudes a la vez no se salten el límite. */
async function sumar(clave: string, minutos: number): Promise<number> {
  const [{ cuenta }] = await consultar<{ cuenta: number }>(
    `INSERT INTO limites (clave, cuenta, vence) VALUES ($1, 1, now() + $2::int * interval '1 minute')
     ON CONFLICT (clave) DO UPDATE SET
       cuenta = CASE WHEN limites.vence <= now() THEN 1 ELSE limites.cuenta + 1 END,
       vence = CASE WHEN limites.vence <= now() THEN EXCLUDED.vence ELSE limites.vence END
     RETURNING cuenta`,
    [clave, minutos]
  );
  return cuenta;
}

const devolver = (claves: string[]) =>
  consultar('UPDATE limites SET cuenta = greatest(cuenta - 1, 0) WHERE clave = ANY($1)', [claves]);

export async function limitar(clave: string, maximo: number, minutos: number) {
  if ((await sumar(clave, minutos)) > maximo) throw new ErrorApi(429, 'Demasiados intentos. Espera unos minutos.');
}

export const ANALISIS_POR_DIA = { visitante: 1, cuenta: 3, ip: 5, total: 10 };

/** Aparta un análisis del cupo del día. Devuelve una función para reponerlo si la IA falla. */
export async function apartarAnalisis(ip: string, usuarioId: string | undefined): Promise<() => Promise<unknown>> {
  const { visitante, cuenta, ip: porIp, total } = ANALISIS_POR_DIA;
  const topes: [clave: string, maximo: number, mensaje: string][] = [
    usuarioId
      ? [`analisis:cuenta:${usuarioId}`, cuenta, `Ya usaste tus ${cuenta} análisis de hoy. Vuelve mañana.`]
      : [`analisis:visitante:${ip}`, visitante, `Sin cuenta puedes hacer ${visitante} análisis al día. Crea una para hacer hasta ${cuenta}.`],
    // Evita que alguien cree muchas cuentas para acabarse el cupo de todos
    [`analisis:ip:${ip}`, porIp, 'Desde tu conexión ya se hicieron muchos análisis hoy. Vuelve mañana.'],
    ['analisis:total', total, 'Se acabaron los análisis gratuitos de hoy. Abre un ejemplo o vuelve mañana.'],
  ];
  const usadas: string[] = [];
  for (const [clave, maximo, mensaje] of topes) {
    usadas.push(clave);
    if ((await sumar(clave, DIA)) > maximo) {
      await devolver(usadas);
      throw new ErrorApi(429, mensaje);
    }
  }
  return () => devolver(usadas);
}
