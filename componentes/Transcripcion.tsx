'use client';

import { useEffect, useRef } from 'react';
import { type Cita, ubicarFrase } from '@/lib/citas';
import type { Linea } from '@/lib/transcripcion';

type Tramo = { inicio: number; fin: number; activo: boolean };

function resaltar(texto: string, citas: Cita[], activa: Cita | null) {
  const activo = activa && ubicarFrase(texto, activa.texto);
  const tramos: Tramo[] = activo ? [{ inicio: activo[0], fin: activo[1], activo: true }] : [];
  for (const cita of citas) {
    const lugar = ubicarFrase(texto, cita.texto);
    // Las citas pueden cruzarse: se resalta la primera, y la elegida siempre gana
    if (lugar && !tramos.some((t) => lugar[0] < t.fin && t.inicio < lugar[1])) {
      tramos.push({ inicio: lugar[0], fin: lugar[1], activo: false });
    }
  }
  tramos.sort((a, b) => a.inicio - b.inicio);

  const partes = [];
  let desde = 0;
  for (const { inicio, fin, activo: elegido } of tramos) {
    partes.push(
      texto.slice(desde, inicio),
      <mark key={inicio} data-activa={elegido || undefined}>
        {texto.slice(inicio, fin)}
      </mark>
    );
    desde = fin;
  }
  return [...partes, texto.slice(desde)];
}

export function Transcripcion({ lineas, citas, activa }: { lineas: Linea[]; citas: Cita[]; activa: Cita | null }) {
  const lista = useRef<HTMLOListElement>(null);

  useEffect(() => {
    if (!activa) return;
    const linea = lista.current?.querySelector<HTMLElement>(`[data-linea="${activa.linea}"]`);
    if (!linea) return;
    const behavior = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
    const panel = linea.closest('.desliza');
    // Al lado del análisis se mueve solo el panel, para no perder el punto que se está leyendo
    if (panel) {
      const { top, bottom } = panel.getBoundingClientRect();
      // El panel puede seguir por debajo de la ventana: se centra en la parte que se ve
      const visible = Math.min(bottom, window.innerHeight) - top;
      const distancia = linea.getBoundingClientRect().top - top;
      panel.scrollBy({ top: distancia - (visible - linea.offsetHeight) / 2, behavior });
    } else {
      linea.scrollIntoView({ block: 'center', behavior });
    }
  }, [activa]);

  return (
    <ol ref={lista} className="transcripcion">
      {lineas.map((linea) => (
        <li key={linea.numero} data-linea={linea.numero} data-activa={activa?.linea === linea.numero || undefined}>
          <span className="numero">{linea.numero}</span>
          <p>
            {linea.hablante && <strong>{linea.hablante}</strong>}
            {resaltar(
              linea.texto,
              citas.filter((cita) => cita.linea === linea.numero),
              activa?.linea === linea.numero ? activa : null
            )}
          </p>
        </li>
      ))}
    </ol>
  );
}
