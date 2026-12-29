import { analista, arquitecto, revisor } from './agentes';
import { verificarCita, verificarCitas, type Cita } from './citas';
import { diagramaDatos, diagramaProceso } from './diagramas';
import type { Modelo } from './modelo';
import { leerTranscripcion, type Linea, MAXIMO_CARACTERES, numerar } from './transcripcion';

export type Paso = 'analista' | 'verificador' | 'revisor' | 'arquitecto';
export type Avance = { paso: Paso; estado: 'inicio' | 'listo'; ms?: number };

export class ErrorEntrada extends Error {}

export function validarEntrada(texto: string): Linea[] {
  if (texto.length > MAXIMO_CARACTERES) throw new ErrorEntrada('La reunión es demasiado larga. Divídela en partes.');
  const lineas = leerTranscripcion(texto);
  if (lineas.length < 2) throw new ErrorEntrada('Pega al menos dos líneas de la reunión.');
  return lineas;
}

const codigo = (prefijo: string, n: number) => `${prefijo}-${String(n).padStart(2, '0')}`;

/** Reunión en texto → requerimientos con respaldo, contradicciones, pendientes y diagramas. */
export async function analizar(texto: string, modelo: Modelo, alAvanzar: (avance: Avance) => void = () => {}) {
  const lineas = validarEntrada(texto);
  const numerada = numerar(lineas);

  let tokens = 0;
  let citasTotales = 0;
  let citasDescartadas = 0;

  const ejecutar = async <T>(paso: Paso, tarea: () => Promise<T> | T): Promise<T> => {
    const inicio = performance.now();
    alAvanzar({ paso, estado: 'inicio' });
    const resultado = await tarea();
    alAvanzar({ paso, estado: 'listo', ms: Math.round(performance.now() - inicio) });
    return resultado;
  };

  // Sin una cita real, el punto se conserva pero queda marcado como suposición
  const respaldar = <T extends { citas: Cita[] }>(punto: T) => {
    const { validas, descartadas } = verificarCitas(punto.citas, lineas);
    citasTotales += punto.citas.length;
    citasDescartadas += descartadas;
    return { ...punto, citas: validas, conRespaldo: validas.length > 0 };
  };

  const extraido = await ejecutar('analista', () => analista(modelo, numerada));
  tokens += extraido.tokens;

  const { requerimientos, reglas } = await ejecutar('verificador', () => {
    const cuenta = { funcional: 0, no_funcional: 0 };
    return {
      requerimientos: extraido.datos.requerimientos.map((punto) => ({
        id: codigo(punto.tipo === 'funcional' ? 'RF' : 'RNF', ++cuenta[punto.tipo]),
        ...respaldar(punto),
      })),
      reglas: extraido.datos.reglas.map((regla, i) => ({ id: codigo('RN', i + 1), ...respaldar(regla) })),
    };
  });

  const [revision, diseno] = await Promise.all([
    ejecutar('revisor', () => revisor(modelo, numerada, { requerimientos, reglas })),
    ejecutar('arquitecto', () => arquitecto(modelo, { requerimientos, reglas })),
  ]);
  tokens += revision.tokens + diseno.tokens;

  // Una contradicción solo cuenta si las dos frases existen y son distintas
  const contradicciones = revision.datos.contradicciones.flatMap((punto) => {
    const citaA = verificarCita(punto.citaA, lineas);
    const citaB = verificarCita(punto.citaB, lineas);
    citasTotales += 2;
    citasDescartadas += Number(!citaA) + Number(!citaB);
    const distintas = citaA && citaB && (citaA.linea !== citaB.linea || citaA.texto !== citaB.texto);
    return distintas ? [{ ...punto, citaA, citaB }] : [];
  });

  return {
    titulo: extraido.datos.titulo,
    resumen: extraido.datos.resumen,
    lineas,
    actores: extraido.datos.actores,
    requerimientos,
    reglas,
    contradicciones,
    pendientes: revision.datos.pendientes.map(respaldar),
    entidades: diseno.datos.entidades,
    diagramas: { proceso: diagramaProceso(diseno.datos.proceso), datos: diagramaDatos(diseno.datos) },
    metricas: { tokens, citasTotales, citasDescartadas },
  };
}

export type Analisis = Awaited<ReturnType<typeof analizar>>;
