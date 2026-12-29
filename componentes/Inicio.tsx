'use client';

import { useRouter } from 'next/navigation';
import { type FormEvent, useRef, useState } from 'react';
import type { Paso } from '@/lib/analizar';
import { claveEdicion, CLAVE_PROPIO, guardar } from '@/lib/guardado';
import { leerMensajes } from '@/lib/mensajes';
import { limpiarSubtitulos, MAXIMO_CARACTERES } from '@/lib/transcripcion';

const AGENTES: { paso: Paso; nombre: string; tarea: string }[] = [
  { paso: 'analista', nombre: 'Analista', tarea: 'extrae necesidades, reglas y actores' },
  { paso: 'verificador', nombre: 'Verificador', tarea: 'comprueba que cada cita exista en el texto' },
  { paso: 'revisor', nombre: 'Revisor', tarea: 'busca contradicciones y vacíos' },
  { paso: 'arquitecto', nombre: 'Arquitecto', tarea: 'propone el proceso y el modelo de datos' },
];

type Estados = Partial<Record<Paso, { estado: 'inicio' | 'listo'; ms?: number }>>;

const numero = (valor: number) => valor.toLocaleString('es-CO');

export function Inicio() {
  const router = useRouter();
  const [texto, setTexto] = useState('');
  const [error, setError] = useState('');
  const [estados, setEstados] = useState<Estados | null>(null);
  const cancelar = useRef<AbortController | null>(null);

  async function abrirArchivo(archivo: File | undefined) {
    if (!archivo) return;
    const contenido = await archivo.text();
    const limpio = /\.(vtt|srt)$/i.test(archivo.name) ? limpiarSubtitulos(contenido) : contenido;
    setTexto(limpio);
    setError(limpio.trim() ? '' : 'No encontré texto en ese archivo.');
  }

  async function analizar(evento: FormEvent) {
    evento.preventDefault();
    if (texto.trim().split('\n').filter((linea) => linea.trim()).length < 2) {
      return setError('Pega al menos dos líneas de la reunión.');
    }
    if (texto.length > MAXIMO_CARACTERES) {
      return setError(`La reunión pasa de ${numero(MAXIMO_CARACTERES)} caracteres. Divídela en partes.`);
    }
    const control = new AbortController();
    cancelar.current = control;
    setError('');
    setEstados({});
    try {
      const respuesta = await fetch('/api/analizar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ texto }),
        signal: control.signal,
      });
      if (!respuesta.ok || !respuesta.body) {
        const cuerpo = await respuesta.json().catch(() => null);
        throw new Error(cuerpo?.mensaje);
      }
      for await (const mensaje of leerMensajes(respuesta.body)) {
        if (mensaje.tipo === 'error') throw new Error(mensaje.mensaje);
        if (mensaje.tipo === 'listo') {
          if (mensaje.id) return router.push(`/proyectos/${mensaje.id}`);
          guardar(claveEdicion(CLAVE_PROPIO), null);
          guardar(CLAVE_PROPIO, mensaje.analisis);
          return router.push('/analisis');
        }
        setEstados((previos) => ({ ...previos, [mensaje.paso]: mensaje }));
      }
      throw new Error();
    } catch (fallo) {
      setEstados(null);
      if (control.signal.aborted) return;
      const mensaje = fallo instanceof Error && !(fallo instanceof TypeError) ? fallo.message : '';
      setError(mensaje || 'Se cortó la conexión. Tu texto sigue aquí: intenta de nuevo.');
    }
  }

  if (estados) {
    return (
      <section className="avance" aria-labelledby="titulo-avance">
        <h2 id="titulo-avance">Analizando la reunión</h2>
        <p className="suave">Suele tardar menos de un minuto. No cierres esta página.</p>
        <ol aria-live="polite">
          {AGENTES.map(({ paso, nombre, tarea }) => {
            const actual = estados[paso];
            const estado = !actual ? 'espera' : actual.estado === 'inicio' ? 'curso' : 'listo';
            return (
              <li key={paso} data-estado={estado}>
                <span>
                  <strong>{nombre}</strong> {tarea}
                </span>
                <span className="suave">
                  {estado === 'listo' ? `Listo, ${((actual?.ms ?? 0) / 1000).toFixed(0)} s` : estado === 'curso' ? 'En curso' : 'En espera'}
                </span>
              </li>
            );
          })}
        </ol>
        <button type="button" onClick={() => cancelar.current?.abort()}>
          Cancelar
        </button>
      </section>
    );
  }

  return (
    <form className="entrada" onSubmit={analizar} noValidate>
      <label htmlFor="reunion">Transcripción o notas</label>
      <textarea
        id="reunion"
        value={texto}
        onChange={(evento) => setTexto(evento.target.value)}
        placeholder={'Laura: Necesito registrar cada préstamo…\nMarcos: ¿Y quién lo registra?'}
        aria-invalid={Boolean(error)}
        aria-describedby="aviso-privacidad error-entrada"
        rows={10}
      />
      <p id="error-entrada" className="error" role="alert">
        {error}
      </p>
      <div className="acciones">
        <button className="principal">Analizar reunión</button>
        <label className="boton">
          Subir archivo
          <input
            type="file"
            accept=".txt,.md,.vtt,.srt"
            className="oculto"
            onChange={(evento) => {
              void abrirArchivo(evento.target.files?.[0]);
              evento.target.value = '';
            }}
          />
        </label>
        <span className="suave">TXT, MD, VTT o SRT</span>
      </div>
      <p id="aviso-privacidad" className="suave">
        No pegues información confidencial: el texto se procesa con Gemini, un servicio externo de Google. Con sesión iniciada, el
        análisis queda guardado en tu cuenta.
      </p>
    </form>
  );
}
