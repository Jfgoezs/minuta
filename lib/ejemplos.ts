import biblioteca from '@/ejemplos/analizados/biblioteca.json';
import taller from '@/ejemplos/analizados/taller.json';
import type { Analisis } from './analizar';

export const EJEMPLOS = { biblioteca, taller } as unknown as Record<string, Analisis>;
