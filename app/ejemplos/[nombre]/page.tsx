import type { Metadata } from 'next';
import { ResultadoLocal } from '@/componentes/ResultadoLocal';
import { EJEMPLOS } from '@/lib/ejemplos';

type Props = { params: Promise<{ nombre: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(EJEMPLOS).map((nombre) => ({ nombre }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `${EJEMPLOS[(await params).nombre].titulo} | Minuta` };
}

export default async function Ejemplo({ params }: Props) {
  const { nombre } = await params;
  return (
    <main>
      <ResultadoLocal original={EJEMPLOS[nombre]} clave={`minuta:ejemplo:${nombre}`} />
    </main>
  );
}
