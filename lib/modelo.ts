import type { z } from 'zod';

export type Peticion<T> = {
  instrucciones: string;
  entrada: string;
  esquema: z.ZodType<T>;
};
export type Respuesta<T> = { datos: T; tokens: number };

/** Lo que los agentes necesitan de una IA. Permite cambiar de proveedor y probar sin gastar cuota. */
export type Modelo = <T>(peticion: Peticion<T>) => Promise<Respuesta<T>>;

export class ErrorModelo extends Error {
  constructor(
    readonly motivo: 'clave' | 'cuota' | 'servicio' | 'respuesta',
    mensaje: string,
    opciones?: ErrorOptions
  ) {
    super(mensaje, opciones);
  }
}

/** Si un modelo agota su cuota o falla, sigue con el siguiente. Cada modelo tiene su propio límite. */
export const conRespaldo =
  (modelos: Modelo[]): Modelo =>
  async (peticion) => {
    let ultimo: unknown;
    for (const modelo of modelos) {
      try {
        return await modelo(peticion);
      } catch (error) {
        // Con una clave mala fallarían todos: no tiene sentido seguir
        if (!(error instanceof ErrorModelo) || error.motivo === 'clave') throw error;
        ultimo = error;
      }
    }
    throw ultimo;
  };

/** Deja pasar una petición cada `ms`, para respetar el límite por minuto. */
export function espaciar(modelo: Modelo, ms: number): Modelo {
  let turno = 0;
  return async (peticion) => {
    const ahora = Date.now();
    turno = Math.max(ahora, turno + ms);
    if (turno > ahora) await new Promise((resolver) => setTimeout(resolver, turno - ahora));
    return modelo(peticion);
  };
}
