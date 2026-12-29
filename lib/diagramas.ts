import type { Arquitecto } from './esquemas';

// La IA entrega datos y el código escribe Mermaid: así el diagrama siempre es válido.
const etiqueta = (texto: string) => `"${texto.replace(/["#<>`\\]/g, ' ').replace(/\s+/g, ' ').trim()}"`;

const FORMAS = {
  inicio: ['([', '])'],
  fin: ['([', '])'],
  actividad: ['[', ']'],
  decision: ['{', '}'],
} as const;

export function diagramaProceso(proceso: Arquitecto['proceso']): string {
  const ids = new Map(proceso.map((paso, i) => [paso.id, `n${i + 1}`]));
  const nodos = proceso.map((paso) => {
    const [abre, cierra] = FORMAS[paso.tipo];
    return `  ${ids.get(paso.id)}${abre}${etiqueta(paso.texto)}${cierra}`;
  });
  const flechas = proceso.flatMap((paso) =>
    paso.siguientes
      .filter((siguiente) => ids.has(siguiente.id))
      .map(({ id, condicion }) => `  ${ids.get(paso.id)} -->${condicion ? `|${etiqueta(condicion)}|` : ''} ${ids.get(id)}`)
  );
  return ['flowchart TD', ...nodos, ...flechas].join('\n');
}

const CARDINALIDAD = { uno_a_uno: '||--||', uno_a_muchos: '||--o{', muchos_a_muchos: '}o--o{' } as const;

const identificador = (texto: string) =>
  texto
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .replace(/^(\d)/, 'n$1') || 'sin_nombre';

export function diagramaDatos({ entidades, relaciones }: Pick<Arquitecto, 'entidades' | 'relaciones'>): string {
  const nombres = new Set(entidades.map((entidad) => identificador(entidad.nombre)));
  const bloques = entidades.map(({ nombre, atributos }) =>
    [`  ${identificador(nombre)} {`, ...atributos.map((atributo) => `    campo ${identificador(atributo)}`), '  }'].join('\n')
  );
  const lineas = relaciones
    .map((relacion) => ({ ...relacion, desde: identificador(relacion.desde), hacia: identificador(relacion.hacia) }))
    .filter(({ desde, hacia }) => nombres.has(desde) && nombres.has(hacia))
    .map(({ desde, hacia, tipo, descripcion }) => `  ${desde} ${CARDINALIDAD[tipo]} ${hacia} : ${etiqueta(descripcion)}`);
  return ['erDiagram', ...bloques, ...lineas].join('\n');
}
