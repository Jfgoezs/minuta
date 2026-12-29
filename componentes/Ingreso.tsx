'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useState } from 'react';
import { mensajeDe, pedir } from './peticion';

export function Ingreso() {
  const router = useRouter();
  const [nueva, setNueva] = useState(false);
  const [error, setError] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(evento.currentTarget));
    setError('');
    setEnviando(true);
    try {
      await pedir('POST', nueva ? '/api/cuenta/registro' : '/api/cuenta/ingreso', datos);
      router.push('/proyectos');
      router.refresh();
    } catch (fallo) {
      setError(mensajeDe(fallo));
      setEnviando(false);
    }
  }

  return (
    <>
      <h1>{nueva ? 'Crear cuenta' : 'Iniciar sesión'}</h1>
      <p>Con una cuenta tus análisis quedan guardados y puedes hacer hasta 3 al día.</p>
      <form className="formulario" onSubmit={enviar} noValidate>
        {nueva && (
          <label>
            Nombre
            <input name="nombre" autoComplete="name" />
          </label>
        )}
        <label>
          Correo
          <input name="correo" type="email" autoComplete="email" />
        </label>
        <label>
          Contraseña
          <input name="clave" type="password" autoComplete={nueva ? 'new-password' : 'current-password'} aria-describedby={nueva ? 'ayuda-clave' : undefined} />
        </label>
        {nueva && (
          <p id="ayuda-clave" className="suave">
            Mínimo 8 caracteres. Guárdala bien: todavía no se puede recuperar.
          </p>
        )}
        <p className="error" role="alert">
          {error}
        </p>
        <button className="principal" disabled={enviando}>
          {nueva ? 'Crear cuenta' : 'Iniciar sesión'}
        </button>
      </form>
      <p>
        {nueva ? '¿Ya tienes cuenta?' : '¿Aún no tienes cuenta?'}{' '}
        <button
          type="button"
          className="enlace"
          onClick={() => {
            setNueva(!nueva);
            setError('');
          }}
        >
          {nueva ? 'Inicia sesión' : 'Crea una'}
        </button>
      </p>
    </>
  );
}
