import Link from 'next/link';

export default function NoEncontrada() {
  return (
    <main className="portada">
      <h1>No encontré esta página</h1>
      <p>
        Puede que se haya eliminado o que la dirección esté mal. <Link href="/">Ir al inicio</Link>.
      </p>
    </main>
  );
}
