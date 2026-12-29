import { readdirSync, readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { puntuar, type Respuestas, ubicar } from '../lib/evaluar';
import { espaciar, type Modelo } from '../lib/modelo';
import { leerTranscripcion } from '../lib/transcripcion';

const RESPUESTAS: Record<string, Respuestas> = JSON.parse(readFileSync('evaluacion/respuestas.json', 'utf8'));
const leer = (nombre: string) => leerTranscripcion(readFileSync(`evaluacion/reuniones/${nombre}.txt`, 'utf8'));

describe('respuestas escritas a mano', () => {
  it('hay una por reunión', () => {
    expect(readdirSync('evaluacion/reuniones').map((f) => f.replace('.txt', '')).sort()).toEqual(Object.keys(RESPUESTAS).sort());
  });
  it.each(Object.entries(RESPUESTAS))('%s: sus frases existen y sus patrones son válidos', (nombre, r) => {
    const lineas = leer(nombre);
    for (const { frases } of [...r.esperados, ...r.contradicciones]) expect(ubicar(frases, lineas)).toHaveLength(frases.length);
    for (const { patron } of [...r.esperados, ...r.pendientes, ...r.trampas]) expect(() => new RegExp(patron ?? '', 'iu')).not.toThrow();
  });
});

describe('puntuar', () => {
  const lineas = leer('01-barberia');
  const req = (titulo: string, linea?: number) => ({
    id: 'RF-01', tipo: 'funcional' as const, titulo, historia: '', criterios: [],
    citas: linea ? [{ linea, texto: 'x' }] : [], conRespaldo: Boolean(linea),
  });
  const base = { lineas, reglas: [], contradicciones: [], pendientes: [], metricas: { tokens: 0, citasTotales: 0, citasDescartadas: 0 } };

  it('un análisis vacío no encuentra nada', () => {
    const p = puntuar({ ...base, requerimientos: [] }, RESPUESTAS['01-barberia']);
    expect(p.omitidos).toHaveLength(4);
    expect(p.contradiccionesOmitidas).toEqual(['Duración del turno']);
  });
  it('distingue aciertos, puntos no esperados y trampas', () => {
    const p = puntuar({ ...base, requerimientos: [req('Reservar', 3), req('Turnos de 45 minutos', 8), req('Vender productos', 10), req('Inventado')] }, RESPUESTAS['01-barberia']);
    expect(p.omitidos).not.toContain('Reservar turno');
    expect(p.noEsperados).toHaveLength(2);
    expect(p.sinRespaldo).toBe(1);
    expect(p.caidas).toEqual(['Vender productos']);
  });
  it('solo acepta la contradicción con las dos frases correctas', () => {
    const c = (a: number, b: number) => ({ tema: 't', detalle: '', pregunta: '', citaA: { linea: a, texto: '' }, citaB: { linea: b, texto: '' } });
    const p = puntuar({ ...base, requerimientos: [], contradicciones: [c(8, 7), c(3, 7)] }, RESPUESTAS['01-barberia']);
    expect(p.contradiccionesOmitidas).toEqual([]);
    expect(p.contradiccionesFalsas).toHaveLength(1);
  });
});

describe('espaciar', () => {
  afterEach(() => vi.useRealTimers());
  it('separa las peticiones simultáneas', async () => {
    vi.useFakeTimers();
    const inicio = Date.now();
    const momentos: number[] = [];
    const modelo = espaciar((async () => {
      momentos.push(Date.now() - inicio);
      return { datos: null, tokens: 0 };
    }) as unknown as Modelo, 1000);
    const peticion = {} as Parameters<Modelo>[0];
    const todas = Promise.all([modelo(peticion), modelo(peticion), modelo(peticion)]);
    await vi.runAllTimersAsync();
    await todas;
    expect(momentos).toEqual([0, 1000, 2000]);
  });
});
