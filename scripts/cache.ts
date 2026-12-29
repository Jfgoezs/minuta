import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { z } from 'zod';
import type { Modelo } from '../lib/modelo';

/** Guarda cada respuesta de la IA: una petición idéntica no vuelve a gastar cuota. */
export function conCache(modelo: Modelo, carpeta: string, version: string): Modelo {
  return async (peticion) => {
    const { instrucciones, entrada, esquema } = peticion;
    const huella = createHash('sha256')
      .update(JSON.stringify([version, instrucciones, entrada, z.toJSONSchema(esquema)]))
      .digest('hex')
      .slice(0, 16);
    const archivo = `${carpeta}/${huella}.json`;
    const guardada = await readFile(archivo, 'utf8').then(JSON.parse, () => null);
    if (guardada) return { datos: esquema.parse(guardada.datos), tokens: guardada.tokens };

    const respuesta = await modelo(peticion);
    await mkdir(carpeta, { recursive: true });
    await writeFile(archivo, JSON.stringify(respuesta, null, 2));
    return respuesta;
  };
}
