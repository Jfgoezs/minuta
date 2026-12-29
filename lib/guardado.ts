import { useSyncExternalStore } from 'react';

const EVENTO = 'minuta:guardado';
export const CLAVE_PROPIO = 'minuta:analisis';
export const claveEdicion = (clave: string) => `${clave}:edicion`;

// El navegador puede bloquear el almacenamiento: la app sigue funcionando mientras no se recargue
const memoria = new Map<string, string>();

function leer(clave: string): string | null {
  try {
    return localStorage.getItem(clave) ?? memoria.get(clave) ?? null;
  } catch {
    return memoria.get(clave) ?? null;
  }
}

export function guardar(clave: string, valor: unknown) {
  const texto = valor === null ? null : JSON.stringify(valor);
  memoria.delete(clave);
  try {
    if (texto === null) localStorage.removeItem(clave);
    else localStorage.setItem(clave, texto);
  } catch {
    if (texto !== null) memoria.set(clave, texto);
  }
  window.dispatchEvent(new Event(EVENTO));
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar);
  window.addEventListener('storage', avisar);
  return () => {
    window.removeEventListener(EVENTO, avisar);
    window.removeEventListener('storage', avisar);
  };
}

/** undefined mientras carga la página, null si no hay nada guardado. */
export function useGuardado<T>(clave: string): T | null | undefined {
  const texto = useSyncExternalStore(suscribir, () => leer(clave), () => undefined);
  if (!texto) return texto as null | undefined;
  try {
    return JSON.parse(texto) as T;
  } catch {
    return null;
  }
}
