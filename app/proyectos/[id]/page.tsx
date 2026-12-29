import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ResultadoCuenta } from '@/componentes/ResultadoCuenta';
import { exigirUsuario } from '@/lib/servidor/pagina';
import { leerProyecto } from '@/lib/servidor/proyectos';

export const metadata: Metadata = { title: 'Proyecto | Minuta' };

export default async function PaginaProyecto({ params }: { params: Promise<{ id: string }> }) {
  const usuario = await exigirUsuario();
  const proyecto = await leerProyecto(usuario.id, (await params).id);
  if (!proyecto) notFound();
  return (
    <main>
      <ResultadoCuenta {...proyecto} />
    </main>
  );
}
