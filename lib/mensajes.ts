import type { Analisis, Avance } from './analizar';

/** Lo que el servidor envía mientras analiza, una línea JSON por mensaje. */
export type Mensaje =
  | ({ tipo: 'avance' } & Avance)
  | { tipo: 'listo'; analisis: Analisis; id: string | null }
  | { tipo: 'error'; mensaje: string };

export async function* leerMensajes(cuerpo: ReadableStream<Uint8Array>): AsyncGenerator<Mensaje> {
  const lector = cuerpo.getReader();
  const decodificador = new TextDecoder();
  let pendiente = '';
  for (;;) {
    const { done, value } = await lector.read();
    pendiente += done ? decodificador.decode() : decodificador.decode(value, { stream: true });
    const lineas = pendiente.split('\n');
    pendiente = done ? '' : (lineas.pop() ?? '');
    for (const linea of lineas) if (linea) yield JSON.parse(linea);
    if (done) return;
  }
}
