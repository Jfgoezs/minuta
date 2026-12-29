export type Linea = { numero: number; hablante: string | null; texto: string };

export const MAXIMO_CARACTERES = 100_000;

const HORA = /^\[?\d{1,2}:\d{2}(?::\d{2})?\]?\s*[-–]?\s*/;
const HABLANTE = /^([\p{L}][\p{L}\p{N} .'()/-]{0,59}):\s+(.+)$/u;

/** Quita las marcas de tiempo de un archivo .vtt o .srt (Teams, Meet, Zoom) y une lo que dice seguido cada persona. */
export function limpiarSubtitulos(texto: string): string {
  const turnos: { hablante: string; texto: string }[] = [];
  for (const bloque of texto.replace(/\r/g, '').split(/\n{2,}/)) {
    const lineas = bloque.split('\n');
    const tiempo = lineas.findIndex((linea) => linea.includes('-->'));
    if (tiempo < 0) continue;
    const contenido = lineas.slice(tiempo + 1).join(' ');
    const voz = /<v(?:\.\S+)?\s+([^>]+)>/.exec(contenido)?.[1].trim();
    const limpio = contenido.replace(/<[^>]*>/g, '').trim();
    if (!limpio) continue;
    const partes = HABLANTE.exec(limpio);
    const hablante = voz ?? partes?.[1] ?? '';
    const dicho = voz ? limpio : (partes?.[2] ?? limpio);
    const anterior = turnos.at(-1);
    if (anterior && hablante && anterior.hablante === hablante) anterior.texto += ` ${dicho}`;
    else turnos.push({ hablante, texto: dicho });
  }
  return turnos.map((turno) => (turno.hablante ? `${turno.hablante}: ${turno.texto}` : turno.texto)).join('\n');
}

/** Convierte el texto pegado en líneas numeradas, con quién habla si se puede saber. */
export function leerTranscripcion(texto: string): Linea[] {
  return texto
    .normalize('NFC')
    .split(/\r?\n/)
    .map((linea) => linea.replace(HORA, '').trim())
    .filter(Boolean)
    .map((linea, i) => {
      const partes = HABLANTE.exec(linea);
      return { numero: i + 1, hablante: partes?.[1] ?? null, texto: partes?.[2] ?? linea };
    });
}

export const numerar = (lineas: Linea[]) =>
  lineas.map(({ numero, hablante, texto }) => `${numero}. ${hablante ? `${hablante}: ` : ''}${texto}`).join('\n');
