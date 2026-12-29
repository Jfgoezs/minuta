import { describe, expect, it, vi } from 'vitest';
import { ubicarFrase } from '../lib/citas';
import { aMarkdown, armarDocumento } from '../lib/documento';
import { enDuda } from '../lib/duda';
import { EJEMPLOS } from '../lib/ejemplos';
import { dibujar } from '../lib/mermaid';
import { limpiarSubtitulos } from '../lib/transcripcion';
import { aWord } from '../lib/word';

const { biblioteca } = EJEMPLOS;

describe('ejemplos publicados', () => {
  it.each(Object.entries(EJEMPLOS))('%s: cada cita está en su línea', (_, a) => {
    for (const { citas } of [...a.requerimientos, ...a.reglas, ...a.pendientes])
      for (const cita of citas) expect(ubicarFrase(a.lineas[cita.linea - 1].texto, cita.texto)).not.toBeNull();
  });
  it.each(Object.entries(EJEMPLOS))('%s: sus diagramas se dibujan con tildes', async (_, a) => {
    const { svg } = await dibujar('p', a.diagramas.proceso);
    expect(svg).toMatch(/[áéíóú]/);
    expect((await dibujar('d', a.diagramas.datos)).width).toBeGreaterThan(0);
  });
  it('solo queda en duda la regla que contradijeron', () => {
    const dudas = [...biblioteca.requerimientos, ...biblioteca.reglas].filter((p) => enDuda(p.citas, biblioteca.contradicciones));
    expect(dudas.map(({ id }) => id)).toEqual(['RN-02']);
  });
});

it('ubica la frase en el texto original', () => {
  const texto = 'Sí. «Son 15 días», creo.';
  const [inicio, fin] = ubicarFrase(texto, 'son 15 DÍAS') ?? [];
  expect(texto.slice(inicio, fin)).toBe('Son 15 días');
});

describe('subtítulos', () => {
  it('lee VTT de Teams y une los turnos seguidos', () => {
    const vtt = 'WEBVTT\r\n\r\n1\r\n00:00:01.000 --> 00:00:02.000\r\n<v Ana Ruiz>Hola</v>\r\n\r\n2\r\n00:00:02.000 --> 00:00:03.000\r\n<v Ana Ruiz>a todos</v>\r\n\r\n3\r\n00:00:03.000 --> 00:00:04.000\r\n<v Luis>Listo</v>';
    expect(limpiarSubtitulos(vtt)).toBe('Ana Ruiz: Hola a todos\nLuis: Listo');
  });
  it('lee SRT con y sin nombre', () => {
    expect(limpiarSubtitulos('1\n00:00:01,000 --> 00:00:02,000\nAna: Hola\n\n2\n00:00:02,000 --> 00:00:03,000\nsin nombre')).toBe('Ana: Hola\nsin nombre');
  });
});

describe('exportar', () => {
  it('Markdown incluye cada punto, sus citas y los diagramas', () => {
    const md = aMarkdown(armarDocumento(biblioteca));
    for (const { id } of [...biblioteca.requerimientos, ...biblioteca.reglas]) expect(md).toContain(`### ${id} `);
    expect(md).toContain('> «Son 15 días.» (Laura (Biblioteca), línea 7)');
    expect(md.match(/```mermaid/g)).toHaveLength(2);
    expect(md).not.toMatch(/^- .*\n[^-\n]/m);
  });
  it('Word genera un archivo .docx con las imágenes', async () => {
    const png = vi.fn(async () => ({ datos: new Uint8Array([1]), ancho: 2000, alto: 500 }));
    const bytes = new Uint8Array(await (await aWord(armarDocumento(biblioteca), png)).arrayBuffer());
    expect(String.fromCharCode(bytes[0], bytes[1])).toBe('PK');
    expect(png).toHaveBeenCalledTimes(2);
  });
});
