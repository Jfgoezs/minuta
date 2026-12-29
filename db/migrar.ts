// Aplica en orden los archivos de db/migraciones que falten.
import { readdir, readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { Client } from 'pg';

const CARPETA = new URL('./migraciones/', import.meta.url);

export async function migrar(url: string): Promise<string[]> {
  const cliente = new Client({ connectionString: url });
  await cliente.connect();
  try {
    await cliente.query('BEGIN');
    // Dos despliegues a la vez no aplican la misma migración
    await cliente.query('SELECT pg_advisory_xact_lock(4021)');
    await cliente.query('CREATE TABLE IF NOT EXISTS migraciones (nombre text PRIMARY KEY, aplicada timestamptz NOT NULL DEFAULT now())');
    const { rows } = await cliente.query<{ nombre: string }>('SELECT nombre FROM migraciones');
    const hechas = new Set(rows.map(({ nombre }) => nombre));
    const nuevas = (await readdir(CARPETA)).filter((nombre) => nombre.endsWith('.sql') && !hechas.has(nombre)).sort();
    for (const nombre of nuevas) {
      await cliente.query(await readFile(new URL(nombre, CARPETA), 'utf8'));
      await cliente.query('INSERT INTO migraciones (nombre) VALUES ($1)', [nombre]);
    }
    await cliente.query('COMMIT');
    return nuevas;
  } finally {
    await cliente.end();
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.env.DATABASE_URL) throw new Error('Falta DATABASE_URL');
  migrar(process.env.DATABASE_URL).then(
    (nuevas) => console.log(nuevas.length ? `Aplicadas: ${nuevas.join(', ')}` : 'La base ya estaba al día'),
    (error: Error) => {
      console.error(error.message);
      process.exitCode = 1;
    }
  );
}
