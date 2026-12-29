import type { Linea } from './transcripcion';

export type Cita = { linea: number; texto: string };

const PALABRAS_MINIMAS = 2;

const separar = (texto: string) => [...texto.matchAll(/[\p{L}\p{N}]+/gu)];

/**
 * Posición de la frase dentro del texto, o null si no está.
 * Ignora mayúsculas, espacios, comillas y puntuación, pero no las palabras ni sus tildes.
 */
export function ubicarFrase(texto: string, frase: string): [inicio: number, fin: number] | null {
  const palabras = separar(texto);
  const buscadas = separar(frase.normalize('NFC')).map(([palabra]) => palabra.toLowerCase());
  if (buscadas.length < PALABRAS_MINIMAS) return null;
  for (let i = 0; i + buscadas.length <= palabras.length; i++) {
    if (buscadas.every((buscada, k) => palabras[i + k][0].toLowerCase() === buscada)) {
      const ultima = palabras[i + buscadas.length - 1];
      return [palabras[i].index, ultima.index + ultima[0].length];
    }
  }
  return null;
}

/**
 * Comprueba que la frase exista de verdad en la transcripción.
 * Si el modelo acertó la frase pero no la línea, corrige la línea.
 */
export function verificarCita(cita: Cita, lineas: Linea[]): Cita | null {
  const indicada = lineas.find((linea) => linea.numero === cita.linea);
  if (indicada && ubicarFrase(indicada.texto, cita.texto)) return cita;

  const real = lineas.find((linea) => ubicarFrase(linea.texto, cita.texto));
  return real ? { ...cita, linea: real.numero } : null;
}

export function verificarCitas(citas: Cita[], lineas: Linea[]) {
  const validas = citas.map((cita) => verificarCita(cita, lineas)).filter((cita) => cita !== null);
  return { validas, descartadas: citas.length - validas.length };
}
