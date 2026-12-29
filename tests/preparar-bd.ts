import { migrar } from '../db/migrar';

// Las pruebas vacían la base, por eso exigen una propia cuyo nombre termine en _test.
export default async function preparar() {
  const url = process.env.TEST_DATABASE_URL;
  if (!url || !new URL(url).pathname.endsWith('_test')) {
    throw new Error('Define TEST_DATABASE_URL con una base cuyo nombre termine en _test');
  }
  process.env.DATABASE_URL = url;
  await migrar(url);
}
