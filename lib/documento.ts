import type { Analisis } from './analizar';
import type { Cita } from './citas';
import { enDuda } from './duda';

export type Bloque =
  | { tipo: 'titulo'; nivel: 1 | 2 | 3; texto: string }
  | { tipo: 'parrafo' | 'cita' | 'elemento'; texto: string }
  | { tipo: 'diagrama'; nombre: string; codigo: string };

/** Contenido del documento, sin formato: Markdown y Word se generan a partir de esta lista. */
export function armarDocumento(a: Analisis): Bloque[] {
  const quien = new Map(a.lineas.map(({ numero, hablante }) => [numero, hablante]));
  const citar = (cita: Cita): Bloque => ({
    tipo: 'cita',
    texto: `«${cita.texto}» (${[quien.get(cita.linea), `línea ${cita.linea}`].filter(Boolean).join(', ')})`,
  });
  const respaldo = (citas: Cita[]): Bloque[] => [
    ...(citas.length ? citas.map(citar) : [{ tipo: 'parrafo', texto: 'Suposición: nadie lo dijo en la reunión.' } as const]),
    ...(enDuda(citas, a.contradicciones) ? [{ tipo: 'parrafo', texto: 'Por confirmar: hay versiones distintas.' } as const] : []),
  ];
  const seccion = (texto: string, bloques: Bloque[]): Bloque[] =>
    bloques.length ? [{ tipo: 'titulo', nivel: 2, texto }, ...bloques] : [];

  return [
    { tipo: 'titulo', nivel: 1, texto: a.titulo },
    { tipo: 'parrafo', texto: a.resumen },
    ...seccion('Actores', a.actores.map((x) => ({ tipo: 'elemento', texto: `${x.nombre}: ${x.descripcion}` }))),
    ...seccion(
      'Requerimientos',
      a.requerimientos.flatMap((r): Bloque[] => [
        { tipo: 'titulo', nivel: 3, texto: `${r.id} ${r.titulo}` },
        { tipo: 'parrafo', texto: r.historia },
        ...r.criterios.map((texto) => ({ tipo: 'elemento', texto }) as const),
        ...respaldo(r.citas),
      ])
    ),
    ...seccion(
      'Reglas de negocio',
      a.reglas.flatMap((r): Bloque[] => [{ tipo: 'titulo', nivel: 3, texto: `${r.id} ${r.texto}` }, ...respaldo(r.citas)])
    ),
    ...seccion(
      'Contradicciones',
      a.contradicciones.flatMap((c): Bloque[] => [
        { tipo: 'titulo', nivel: 3, texto: c.tema },
        { tipo: 'parrafo', texto: c.pregunta },
        citar(c.citaA),
        citar(c.citaB),
      ])
    ),
    ...seccion(
      'Preguntas pendientes',
      a.pendientes.map((p) => ({ tipo: 'elemento', texto: p.pregunta + (p.responsable ? ` (${p.responsable})` : '') }))
    ),
    ...seccion('Proceso', [{ tipo: 'diagrama', nombre: 'Diagrama del proceso', codigo: a.diagramas.proceso }]),
    ...seccion('Modelo de datos', [
      { tipo: 'diagrama', nombre: 'Diagrama del modelo de datos', codigo: a.diagramas.datos },
      ...a.entidades.map((e) => ({ tipo: 'elemento', texto: `${e.nombre}: ${e.atributos.join(', ')}` }) as const),
    ]),
  ];
}

export function aMarkdown(bloques: Bloque[]): string {
  const salida = bloques.map((bloque) => {
    switch (bloque.tipo) {
      case 'titulo':
        return `\n${'#'.repeat(bloque.nivel)} ${bloque.texto}\n`;
      case 'parrafo':
        return `${bloque.texto}\n`;
      case 'cita':
        return `> ${bloque.texto}\n`;
      case 'elemento':
        return `- ${bloque.texto}`;
      case 'diagrama':
        return `\`\`\`mermaid\n${bloque.codigo}\n\`\`\`\n`;
    }
  });
  // Un título o una cita después de una lista necesita una línea en blanco
  return `${salida.join('\n').replace(/^(- .*)\n(?=[^-\n])/gm, '$1\n\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}
