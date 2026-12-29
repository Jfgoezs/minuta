// Uso: npm run evaluar            muestra lo ya medido, sin gastar cuota
//      npm run evaluar -- 4       mide hasta 4 reuniones más (2 solicitudes cada una)
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { type Analisis, analizar } from '../lib/analizar';
import { esquemaArquitecto } from '../lib/esquemas';
import { puntuar, type Puntaje, type Respuestas } from '../lib/evaluar';
import { crearGemini } from '../lib/gemini';
import { ErrorModelo, espaciar, type Modelo } from '../lib/modelo';
import { conCache } from './cache';

const CARPETA = 'evaluacion/reuniones';
const PAUSA_MS = 13_000; // 5 solicitudes por minuto
const MODELO = process.env.EVALUAR_MODELO || 'gemini-helium';

// El diseño no se puntúa: no se gasta cuota en él
const sinArquitecto =
  (modelo: Modelo): Modelo =>
  async (peticion) =>
    (peticion.esquema as unknown) === esquemaArquitecto
      ? { datos: peticion.esquema.parse({ entidades: [], relaciones: [], proceso: [] }), tokens: 0 }
      : modelo(peticion);

async function principal() {
  const maximo = Number(process.argv[2] ?? 0);
  const respuestas: Record<string, Respuestas> = JSON.parse(await readFile('evaluacion/respuestas.json', 'utf8'));
  const nombres = (await readdir(CARPETA)).map((archivo) => path.parse(archivo).name).sort();

  const guardado = (modelo: Modelo) => sinArquitecto(conCache(modelo, 'resultados/respuestas', MODELO));
  const soloGuardado = guardado(async () => {
    throw new ErrorModelo('servicio', 'sin medir');
  });
  const casos = await Promise.all(
    nombres.map(async (nombre) => {
      const texto = await readFile(`${CARPETA}/${nombre}.txt`, 'utf8');
      const analisis: Analisis | null = await analizar(texto, soloGuardado).catch((error) => {
        if (error instanceof ErrorModelo) return null;
        throw error;
      });
      return { nombre, texto, analisis };
    })
  );

  const nuevos = casos.filter((caso) => !caso.analisis).slice(0, maximo);
  if (nuevos.length) {
    // Sin reintentos: gastarían cuota. Lo que falle se completa al volver a ejecutar.
    const gemini = crearGemini(process.env.GEMINI_API_KEY ?? '', MODELO, 1);
    const modelo = guardado(espaciar(gemini, PAUSA_MS));
    await Promise.all(
      nuevos.map(async (caso) => {
        try {
          caso.analisis = await analizar(caso.texto, modelo);
          console.log(`medida: ${caso.nombre}`);
        } catch (error) {
          console.error(`sin medir: ${caso.nombre} (${(error as Error).message})`);
        }
      })
    );
  }

  const medidos = casos.flatMap(({ nombre, analisis }) => (analisis ? [{ nombre, p: puntuar(analisis, respuestas[nombre]) }] : []));
  for (const { nombre, p } of medidos) {
    console.log(`\n${nombre}: ${p.esperados - p.omitidos.length}/${p.esperados} encontrados`);
    const listas = { omitidos: p.omitidos, 'no esperados': p.noEsperados, 'cayó en': p.caidas, 'contradicción omitida': p.contradiccionesOmitidas, 'contradicción falsa': p.contradiccionesFalsas, 'pendiente omitido': p.pendientesOmitidos };
    for (const [titulo, lista] of Object.entries(listas)) for (const x of lista) console.log(`  ${titulo}: ${x}`);
  }
  const suma = (f: (p: Puntaje) => number) => medidos.reduce((total, { p }) => total + f(p), 0);
  console.log(`
TOTAL (${MODELO}, ${medidos.length} de ${casos.length} reuniones)
  Encontrados:           ${suma((p) => p.esperados - p.omitidos.length)} de ${suma((p) => p.esperados)}
  No esperados:          ${suma((p) => p.noEsperados.length)} de ${suma((p) => p.puntos)} puntos (revisar a mano)
  Sin respaldo:          ${suma((p) => p.sinRespaldo)}
  Trampas evitadas:      ${suma((p) => p.trampas - p.caidas.length)} de ${suma((p) => p.trampas)}
  Contradicciones:       ${suma((p) => p.contradicciones - p.contradiccionesOmitidas.length)} de ${suma((p) => p.contradicciones)}, falsas: ${suma((p) => p.contradiccionesFalsas.length)}
  Pendientes:            ${suma((p) => p.pendientes - p.pendientesOmitidos.length)} de ${suma((p) => p.pendientes)}
  Citas reales:          ${suma((p) => p.citas - p.citasDescartadas)} de ${suma((p) => p.citas)}`);
}

principal().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
