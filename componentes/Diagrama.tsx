'use client';

import { useEffect, useId, useState, useSyncExternalStore } from 'react';
import { dibujar } from '@/lib/mermaid';

const CONSULTA = '(prefers-color-scheme: dark)';
const suscribir = (avisar: () => void) => {
  const consulta = window.matchMedia(CONSULTA);
  consulta.addEventListener('change', avisar);
  return () => consulta.removeEventListener('change', avisar);
};

export function Diagrama({ codigo, nombre }: { codigo: string; nombre: string }) {
  const id = `d${useId().replace(/\W/g, '')}`;
  const oscuro = useSyncExternalStore(suscribir, () => window.matchMedia(CONSULTA).matches, () => false);
  const [svg, setSvg] = useState('');
  const [fallo, setFallo] = useState(false);

  useEffect(() => {
    let vigente = true;
    dibujar(id, codigo, oscuro).then(
      ({ svg: dibujo }) => vigente && setSvg(dibujo),
      () => vigente && setFallo(true)
    );
    return () => {
      vigente = false;
    };
  }, [id, codigo, oscuro]);

  return (
    <>
      {fallo ? (
        <p>No se pudo dibujar el diagrama. Su código está aquí abajo.</p>
      ) : svg ? (
        // Mermaid limpia el SVG (securityLevel strict) y los textos ya vienen sin símbolos HTML
        <div className="diagrama" role="img" aria-label={nombre} tabIndex={0} dangerouslySetInnerHTML={{ __html: svg }} />
      ) : (
        <p className="suave">Dibujando…</p>
      )}
      <details>
        <summary>Ver código Mermaid</summary>
        <pre>{codigo}</pre>
      </details>
    </>
  );
}
