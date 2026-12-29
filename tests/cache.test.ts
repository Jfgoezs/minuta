import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { expect, it } from 'vitest';
import { z } from 'zod';
import type { Modelo } from '../lib/modelo';
import { conCache } from '../scripts/cache';

it('repite una respuesta guardada solo si la petición es idéntica', async () => {
  const carpeta = await mkdtemp(path.join(tmpdir(), 'minuta-'));
  let llamadas = 0;
  const modelo: Modelo = async ({ esquema }) => ({ datos: esquema.parse({ n: ++llamadas }), tokens: 5 });
  const guardado = conCache(modelo, carpeta, 'm1');
  const peticion = { instrucciones: 'a', entrada: 'b', esquema: z.object({ n: z.number() }) };
  try {
    expect(await guardado(peticion)).toEqual({ datos: { n: 1 }, tokens: 5 });
    expect(await guardado(peticion)).toEqual({ datos: { n: 1 }, tokens: 5 });
    expect((await guardado({ ...peticion, instrucciones: 'otra' })).datos.n).toBe(2);
    expect((await conCache(modelo, carpeta, 'm2')(peticion)).datos.n).toBe(3);
  } finally {
    await rm(carpeta, { recursive: true });
  }
});
