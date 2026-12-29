'use client';

import { useRouter } from 'next/navigation';
import { useRef, useState } from 'react';
import type { Analisis } from '@/lib/analizar';
import { mensajeDe, pedir } from './peticion';
import { Resultado } from './Resultado';

/** Un proyecto guardado en la cuenta. */
export function ResultadoCuenta({ id, original, edicion: inicial }: { id: string; original: Analisis; edicion: Analisis | null }) {
  const router = useRouter();
  const [edicion, setEdicion] = useState(inicial);
  const [error, setError] = useState('');
  const cola = useRef<Promise<void>>(Promise.resolve());

  function editar(nueva: Analisis | null) {
    setEdicion(nueva);
    // En orden: dos cambios seguidos no pueden guardarse al revés
    cola.current = cola.current.then(async () => {
      try {
        await pedir('PUT', `/api/analisis/${id}`, nueva);
        setError('');
      } catch (fallo) {
        setError(`Tu último cambio no se guardó. ${mensajeDe(fallo)}`);
      }
    });
  }

  async function eliminar() {
    if (!window.confirm('¿Eliminar este proyecto? No se puede deshacer.')) return;
    try {
      await pedir('DELETE', `/api/analisis/${id}`);
      router.push('/proyectos');
      router.refresh();
    } catch (fallo) {
      setError(mensajeDe(fallo));
    }
  }

  return (
    <Resultado original={original} edicion={edicion} alEditar={editar}>
      <button type="button" onClick={eliminar}>
        Eliminar proyecto
      </button>
      <span className="error" role="alert">
        {error}
      </span>
    </Resultado>
  );
}
