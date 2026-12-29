'use client';

import type { ReactNode } from 'react';
import type { Analisis } from '@/lib/analizar';
import { claveEdicion, guardar, useGuardado } from '@/lib/guardado';
import { Resultado } from './Resultado';

/** Un análisis cuyas ediciones quedan en este navegador: los ejemplos y el de quien no tiene cuenta. */
export function ResultadoLocal({ original, clave, children }: { original: Analisis; clave: string; children?: ReactNode }) {
  const edicion = useGuardado<Analisis>(claveEdicion(clave));
  return (
    <Resultado original={original} edicion={edicion ?? null} alEditar={(nueva) => guardar(claveEdicion(clave), nueva)}>
      {children}
    </Resultado>
  );
}
