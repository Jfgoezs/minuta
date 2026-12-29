'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { pedir } from './peticion';
import { Tema } from './Tema';

export function Barra() {
  const ruta = usePathname();
  const [nombre, setNombre] = useState<string | null | undefined>(undefined);

  // Al cambiar de página se vuelve a preguntar: la sesión pudo abrirse o cerrarse
  useEffect(() => {
    let vigente = true;
    pedir<{ nombre: string | null }>('GET', '/api/cuenta').then(
      (cuenta) => vigente && setNombre(cuenta.nombre),
      () => vigente && setNombre(null)
    );
    return () => {
      vigente = false;
    };
  }, [ruta]);

  return (
    <nav className="barra" aria-label="Principal">
      <Link href="/" className="marca">
        Minuta
      </Link>
      <Tema />
      {nombre && <Link href="/proyectos" className="boton">Mis proyectos</Link>}
      {nombre === null && ruta !== '/ingresar' && <Link href="/ingresar" className="boton principal">Iniciar sesión</Link>}
    </nav>
  );
}
