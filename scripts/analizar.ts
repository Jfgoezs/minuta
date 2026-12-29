// Uso: npm run analizar -- ejemplos/biblioteca.txt
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { analizar } from '../lib/analizar';
import type { Cita } from '../lib/citas';
import { crearGemini } from '../lib/gemini';

const citar = (citas: Cita[]) =>
  citas.length ? citas.map((cita) => `     "${cita.texto}" (línea ${cita.linea})`).join('\n') : '     Suposición: nadie lo dijo';

async function principal() {
  const archivo = process.argv[2] ?? 'ejemplos/biblioteca.txt';
  const inicio = performance.now();
  const modelo = crearGemini(process.env.GEMINI_API_KEY ?? '', process.env.GEMINI_MODELOS || undefined);
  const r = await analizar(await readFile(archivo, 'utf8'), modelo, ({ paso, estado, ms }) => {
    if (estado === 'listo') console.log(`  ${paso}: ${((ms ?? 0) / 1000).toFixed(1)} s`);
  });

  console.log(`\n${r.titulo}\n${r.resumen}\n\nREQUERIMIENTOS`);
  for (const q of r.requerimientos) console.log(`${q.id} ${q.titulo}\n     ${q.historia}\n${citar(q.citas)}`);
  console.log('\nREGLAS');
  for (const q of r.reglas) console.log(`${q.id} ${q.texto}\n${citar(q.citas)}`);
  console.log('\nCONTRADICCIONES');
  for (const q of r.contradicciones) console.log(`- ${q.tema}: ${q.detalle}\n${citar([q.citaA, q.citaB])}\n     ${q.pregunta}`);
  console.log('\nPENDIENTES');
  for (const q of r.pendientes) console.log(`- ${q.pregunta} (${q.responsable ?? 'sin responsable'})`);

  await mkdir('resultados', { recursive: true });
  const salida = path.join('resultados', `${path.parse(archivo).name}.json`);
  await writeFile(salida, JSON.stringify(r, null, 2));
  const { citasTotales, citasDescartadas, tokens } = r.metricas;
  console.log(`\nCitas verificadas: ${citasTotales - citasDescartadas} de ${citasTotales}. Tokens: ${tokens}. Tiempo: ${((performance.now() - inicio) / 1000).toFixed(1)} s. Guardado en ${salida}`);
}

principal().catch((error: Error) => {
  console.error(error.message);
  process.exitCode = 1;
});
