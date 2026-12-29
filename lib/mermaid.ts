export type Dibujo = { svg: string; width: number; height: number };
export type Imagen = { datos: Uint8Array; ancho: number; alto: number };

// Colores para Word. En pantalla los reemplazan las variables --mermaid-* de globals.css
const COLORES = {
  primaryColor: '#f0e3cc',
  primaryBorderColor: '#1b4532',
  primaryTextColor: '#14251d',
  lineColor: '#1b4532',
  background: '#ffffff',
};

export async function dibujar(id: string, codigo: string): Promise<Dibujo> {
  const { default: mermaid } = await import('mermaid');
  return mermaid.render(id, codigo, { config: { securityLevel: 'strict', theme: 'base', themeVariables: COLORES } });
}

export async function aPng({ svg, width, height }: Dibujo): Promise<Imagen> {
  const nodo = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement;
  nodo.setAttribute('width', String(width));
  nodo.setAttribute('height', String(height));
  const imagen = new Image();
  imagen.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(nodo))}`;
  await imagen.decode();

  const lienzo = document.createElement('canvas');
  const escala = Math.min(2, 8000 / Math.max(width, height));
  lienzo.width = width * escala;
  lienzo.height = height * escala;
  const contexto = lienzo.getContext('2d');
  if (!contexto) throw new Error('Este navegador no puede crear la imagen');
  contexto.fillStyle = '#fff';
  contexto.fillRect(0, 0, lienzo.width, lienzo.height);
  contexto.drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  const blob = await new Promise<Blob | null>((resolver) => lienzo.toBlob(resolver, 'image/png'));
  if (!blob) throw new Error('No se pudo crear la imagen');
  return { datos: new Uint8Array(await blob.arrayBuffer()), ancho: width, alto: height };
}
