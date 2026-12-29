import type { Analisis } from './analizar';
import { verificarCita, type Cita } from './citas';
import type { Linea } from './transcripcion';

type Patron = { que: string; patron: string };
export type Respuestas = {
  esperados: { que: string; frases: string[]; patron?: string }[];
  contradicciones: { que: string; frases: string[] }[];
  pendientes: Patron[];
  trampas: Patron[];
};

export function ubicar(frases: string[], lineas: Linea[]): number[] {
  return frases.map((texto) => {
    const cita = verificarCita({ linea: 0, texto }, lineas);
    if (!cita) throw new Error(`La frase no está en la reunión: ${texto}`);
    return cita.linea;
  });
}

const coincide = (patron: string | undefined, texto: string) => !patron || new RegExp(patron, 'iu').test(texto);
const cruza = (citas: Cita[], lineas: number[]) => citas.some(({ linea }) => lineas.includes(linea));

/** Compara un análisis con las respuestas escritas a mano. No usa IA: el mismo análisis da siempre el mismo puntaje. */
export function puntuar(
  analisis: Pick<Analisis, 'lineas' | 'requerimientos' | 'reglas' | 'contradicciones' | 'pendientes' | 'metricas'>,
  respuestas: Respuestas
) {
  const { lineas } = analisis;
  const requerimientos = analisis.requerimientos.map((r) => ({
    ...r,
    texto: [r.titulo, r.historia, ...r.criterios].join('. '),
  }));
  const puntos = [...requerimientos, ...analisis.reglas];
  const esperados = respuestas.esperados.map((e) => ({ ...e, lineas: ubicar(e.frases, lineas) }));
  const cumple = (punto: (typeof puntos)[number], e: (typeof esperados)[number]) =>
    cruza(punto.citas, e.lineas) && coincide(e.patron, punto.texto);

  const pares = respuestas.contradicciones.map((c) => ({ que: c.que, lineas: ubicar(c.frases, lineas) }));
  const esPar = (c: Analisis['contradicciones'][number], par: (typeof pares)[number]) =>
    par.lineas.every((linea) => linea === c.citaA.linea || linea === c.citaB.linea);

  // Citar una frase contradictoria también es válido: el valor queda "por confirmar"
  const lineasEnDuda = pares.flatMap((par) => par.lineas);
  const preguntas = [...analisis.pendientes, ...analisis.contradicciones].map((p) => `${p.tema}. ${p.pregunta}`);

  return {
    esperados: esperados.length,
    omitidos: esperados.filter((e) => !puntos.some((punto) => cumple(punto, e))).map(({ que }) => que),
    puntos: puntos.length,
    // No siempre son errores: quedan listados para revisarlos a mano
    noEsperados: puntos
      .filter((punto) => !esperados.some((e) => cumple(punto, e)) && !cruza(punto.citas, lineasEnDuda))
      .map(({ id, texto }) => `${id} ${texto}`),
    sinRespaldo: puntos.filter((punto) => !punto.conRespaldo).length,
    trampas: respuestas.trampas.length,
    caidas: respuestas.trampas.filter((t) => requerimientos.some((r) => coincide(t.patron, r.texto))).map(({ que }) => que),
    contradicciones: pares.length,
    contradiccionesOmitidas: pares.filter((par) => !analisis.contradicciones.some((c) => esPar(c, par))).map(({ que }) => que),
    contradiccionesFalsas: analisis.contradicciones.filter((c) => !pares.some((par) => esPar(c, par))).map(({ tema }) => tema),
    pendientes: respuestas.pendientes.length,
    pendientesOmitidos: respuestas.pendientes.filter((p) => !preguntas.some((texto) => coincide(p.patron, texto))).map(({ que }) => que),
    citas: analisis.metricas.citasTotales,
    citasDescartadas: analisis.metricas.citasDescartadas,
  };
}

export type Puntaje = ReturnType<typeof puntuar>;
