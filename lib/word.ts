import { Document, HeadingLevel, ImageRun, Packer, Paragraph, TextRun } from 'docx';
import type { Bloque } from './documento';
import type { Imagen } from './mermaid';

const NIVELES = { 1: HeadingLevel.TITLE, 2: HeadingLevel.HEADING_1, 3: HeadingLevel.HEADING_2 } as const;
const ANCHO_MAXIMO = 600;
const ALTO_MAXIMO = 780;

export async function aWord(bloques: Bloque[], dibujarPng: (codigo: string) => Promise<Imagen>): Promise<Blob> {
  const parrafos: Paragraph[] = [];
  for (const bloque of bloques) {
    if (bloque.tipo === 'titulo') {
      parrafos.push(new Paragraph({ text: bloque.texto, heading: NIVELES[bloque.nivel], keepNext: true, spacing: { before: 240, after: 100 } }));
    } else if (bloque.tipo === 'elemento') {
      parrafos.push(new Paragraph({ text: bloque.texto, bullet: { level: 0 } }));
    } else if (bloque.tipo === 'diagrama') {
      const { datos, ancho, alto } = await dibujarPng(bloque.codigo);
      const escala = Math.min(1, ANCHO_MAXIMO / ancho, ALTO_MAXIMO / alto);
      parrafos.push(
        new Paragraph({
          children: [
            new ImageRun({
              type: 'png',
              data: datos,
              transformation: { width: ancho * escala, height: alto * escala },
              altText: { name: bloque.nombre, title: bloque.nombre, description: bloque.nombre },
            }),
          ],
        })
      );
    } else {
      const cita = bloque.tipo === 'cita';
      parrafos.push(
        new Paragraph({
          children: [new TextRun({ text: bloque.texto, italics: cita, color: cita ? '4A5A62' : undefined })],
          indent: cita ? { left: 360 } : undefined,
          spacing: { after: 100 },
        })
      );
    }
  }
  const documento = new Document({
    creator: 'Minuta',
    styles: { default: { document: { run: { font: 'Calibri', size: 22 } } } },
    sections: [{ children: parrafos }],
  });
  return Packer.toBlob(documento);
}
