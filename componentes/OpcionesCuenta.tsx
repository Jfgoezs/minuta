'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { mensajeDe, pedir } from './peticion';

export function OpcionesCuenta() {
  const router = useRouter();
  const [error, setError] = useState('');

  async function terminar(metodo: string, url: string) {
    try {
      await pedir(metodo, url);
      router.push('/');
      router.refresh();
    } catch (fallo) {
      setError(mensajeDe(fallo));
    }
  }

  return (
    <div className="acciones">
      <button type="button" onClick={() => terminar('POST', '/api/cuenta/salida')}>
        Cerrar sesión
      </button>
      <button
        type="button"
        onClick={() => {
          if (window.confirm('¿Eliminar tu cuenta y todos tus proyectos? No se puede deshacer.')) void terminar('DELETE', '/api/cuenta');
        }}
      >
        Eliminar cuenta
      </button>
      <span className="error" role="alert">
        {error}
      </span>
    </div>
  );
}
