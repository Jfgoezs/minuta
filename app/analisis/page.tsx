'use client';

import Link from 'next/link';
import { GuardarEnCuenta } from '@/componentes/GuardarEnCuenta';
import { ResultadoLocal } from '@/componentes/ResultadoLocal';
import type { Analisis } from '@/lib/analizar';
import { CLAVE_PROPIO, useGuardado } from '@/lib/guardado';

export default function AnalisisPropio() {
  const analisis = useGuardado<Analisis>(CLAVE_PROPIO);
  return (
    <main>
      {analisis ? (
        <ResultadoLocal original={analisis} clave={CLAVE_PROPIO}>
          <GuardarEnCuenta analisis={analisis} />
        </ResultadoLocal>
      ) : (
        analisis === null && (
          <div className="portada">
            <h1>Aún no hay un análisis aquí</h1>
            <p>
              El último que hagas queda guardado solo en este navegador. <Link href="/">Analiza una reunión</Link>.
            </p>
          </div>
        )
      )}
    </main>
  );
}
