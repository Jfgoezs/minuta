'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { Analisis } from '@/lib/analizar';
import { claveEdicion, CLAVE_PROPIO, guardar, useGuardado } from '@/lib/guardado';
import { mensajeDe, pedir } from './peticion';

/** Pasa a la cuenta el análisis que quedó en este navegador, con sus ediciones. */
export function GuardarEnCuenta({ analisis }: { analisis: Analisis }) {
  const router = useRouter();
  const edicion = useGuardado<Analisis>(claveEdicion(CLAVE_PROPIO));
  const [conSesion, setConSesion] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    pedir<{ nombre: string | null }>('GET', '/api/cuenta').then(
      ({ nombre }) => setConSesion(Boolean(nombre)),
      () => {}
    );
  }, []);

  if (!conSesion) return <Link href="/ingresar">Inicia sesión para guardarlo</Link>;

  async function pasar() {
    setGuardando(true);
    try {
      const { id } = await pedir<{ id: string }>('POST', '/api/analisis', analisis);
      if (edicion) await pedir('PUT', `/api/analisis/${id}`, edicion);
      guardar(CLAVE_PROPIO, null);
      guardar(claveEdicion(CLAVE_PROPIO), null);
      router.push(`/proyectos/${id}`);
    } catch (fallo) {
      setError(mensajeDe(fallo));
      setGuardando(false);
    }
  }

  return (
    <>
      <button type="button" onClick={pasar} disabled={guardando}>
        Guardar en mi cuenta
      </button>
      <span className="error" role="alert">
        {error}
      </span>
    </>
  );
}
