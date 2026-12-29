'use client';

import Link from 'next/link';
import type { Analisis } from '@/lib/analizar';
import { CLAVE_PROPIO, useGuardado } from '@/lib/guardado';

export function PendienteLocal() {
  const analisis = useGuardado<Analisis>(CLAVE_PROPIO);
  if (!analisis) return null;
  return (
    <p>
      Tienes un análisis sin guardar en este navegador: <Link href="/analisis">{analisis.titulo}</Link>.
    </p>
  );
}
