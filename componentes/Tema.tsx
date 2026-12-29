'use client';

import { CLAVE_TEMA } from '@/lib/tema';

function cambiar() {
  const { dataset } = document.documentElement;
  dataset.tema = dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
  try {
    localStorage.setItem(CLAVE_TEMA, dataset.tema);
  } catch {
    // Sin almacenamiento, el cambio dura hasta recargar
  }
}

/** Muestra el modo al que se puede cambiar; cuál de los dos se ve lo decide globals.css. */
export function Tema() {
  return (
    <button type="button" className="tema discreto" onClick={cambiar}>
      <span className="a-oscuro">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5Z" />
        </svg>
        <span>Modo oscuro</span>
      </span>
      <span className="a-claro">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v3m0 14v3M2 12h3m14 0h3M4.9 4.9 7 7m10 10 2.1 2.1m0-14.2L17 7M7 17l-2.1 2.1" />
        </svg>
        <span>Modo claro</span>
      </span>
    </button>
  );
}
