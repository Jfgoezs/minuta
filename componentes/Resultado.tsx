'use client';

import { type KeyboardEvent, type ReactNode, useState } from 'react';
import type { Analisis } from '@/lib/analizar';
import type { Cita } from '@/lib/citas';
import { aMarkdown, armarDocumento } from '@/lib/documento';
import { enDuda } from '@/lib/duda';
import { aPng, dibujar } from '@/lib/mermaid';
import { Diagrama } from './Diagrama';
import { Citas, Punto } from './Punto';
import { Transcripcion } from './Transcripcion';

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

type Props = {
  original: Analisis;
  edicion: Analisis | null;
  alEditar: (edicion: Analisis | null) => void;
  children?: ReactNode;
};

export function Resultado({ original, edicion, alEditar, children }: Props) {
  const a = edicion ?? original;
  const [vista, setVista] = useState('requerimientos');
  const [origen, setOrigen] = useState('requerimientos');
  const [activa, setActiva] = useState<Cita | null>(null);
  const [aviso, setAviso] = useState('');

  const preguntas = a.contradicciones.length + a.pendientes.length;
  const vistas = [
    { id: 'requerimientos', nombre: 'Requerimientos', cuenta: a.requerimientos.length },
    { id: 'reglas', nombre: 'Reglas', cuenta: a.reglas.length },
    { id: 'preguntas', nombre: 'Preguntas', cuenta: preguntas },
    { id: 'proceso', nombre: 'Proceso' },
    { id: 'datos', nombre: 'Modelo de datos' },
    { id: 'transcripcion', nombre: 'Transcripción' },
  ];
  const citas = [
    ...[...a.requerimientos, ...a.reglas, ...a.pendientes].flatMap((punto) => punto.citas),
    ...a.contradicciones.flatMap(({ citaA, citaB }) => [citaA, citaB]),
  ];

  const cambiar = (cambios: Partial<Analisis>) => alEditar({ ...a, ...cambios });

  function citar(cita: Cita) {
    setActiva(cita);
    // En pantallas angostas la transcripción no está al lado, sino en su pestaña
    if (!window.matchMedia('(min-width: 60rem)').matches) {
      setOrigen(vista);
      setVista('transcripcion');
    }
  }

  function mover(evento: KeyboardEvent<HTMLDivElement>) {
    const paso = { ArrowRight: 1, ArrowLeft: -1 }[evento.key];
    if (!paso) return;
    const botones = [...evento.currentTarget.querySelectorAll<HTMLButtonElement>('button')].filter((b) => b.offsetParent);
    const siguiente = botones.at((botones.indexOf(evento.target as HTMLButtonElement) + paso) % botones.length);
    siguiente?.focus();
    siguiente?.click();
  }

  async function copiar(texto: string, mensaje: string) {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso(mensaje);
    } catch {
      setAviso('El navegador no permitió copiar.');
    }
  }

  async function exportarWord() {
    setAviso('Preparando el documento…');
    try {
      const { aWord } = await import('@/lib/word');
      let n = 0;
      const blob = await aWord(armarDocumento(a), async (codigo) => aPng(await dibujar(`word${n++}`, codigo)));
      const enlace = document.createElement('a');
      enlace.href = URL.createObjectURL(blob);
      enlace.download = `${a.titulo.replace(/[^\p{L}\p{N}]+/gu, '-').toLowerCase()}.docx`;
      enlace.click();
      setTimeout(() => URL.revokeObjectURL(enlace.href), 10_000);
      setAviso('Documento descargado.');
    } catch (error) {
      console.error(error);
      setAviso('No se pudo crear el documento. Usa Copiar en Markdown.');
    }
  }

  const textoPreguntas = () =>
    [...a.contradicciones.map(({ pregunta }) => pregunta), ...a.pendientes.map((p) => p.pregunta + (p.responsable ? ` (${p.responsable})` : ''))]
      .map((pregunta) => `- ${pregunta}`)
      .join('\n');

  const comunes = { activa, alCitar: citar };

  return (
    <div className="resultado">
      <header>
        <h1>{a.titulo}</h1>
        <p>{a.resumen}</p>
        {preguntas > 0 && (
          <p className="alerta">
            Antes de construir, resuelve{' '}
            <button type="button" className="enlace" onClick={() => setVista('preguntas')}>
              {[
                a.contradicciones.length && plural(a.contradicciones.length, 'contradicción', 'contradicciones'),
                a.pendientes.length && plural(a.pendientes.length, 'pregunta', 'preguntas'),
              ]
                .filter(Boolean)
                .join(' y ')}
            </button>
            .
          </p>
        )}
        <div className="acciones">
          <button type="button" className="principal" onClick={exportarWord}>
            Exportar a Word
          </button>
          <button type="button" onClick={() => copiar(aMarkdown(armarDocumento(a)), 'Copiado en Markdown.')}>
            Copiar en Markdown
          </button>
          {edicion && (
            <button type="button" onClick={() => alEditar(null)}>
              Deshacer mis cambios
            </button>
          )}
          {children}
          <span className="suave" role="status">
            {aviso}
          </span>
        </div>
      </header>

      <div className="columnas">
        <div>
          <div className="pestanas" role="tablist" aria-label="Partes del análisis" onKeyDown={mover}>
            {vistas.map(({ id, nombre, cuenta }) => (
              <button
                key={id}
                type="button"
                role="tab"
                id={`pestana-${id}`}
                aria-selected={vista === id}
                aria-controls="panel"
                tabIndex={vista === id ? 0 : -1}
                onClick={(evento) => {
                  setVista(id);
                  evento.currentTarget.scrollIntoView({ block: 'nearest', inline: 'center' });
                }}
              >
                {nombre}
                {cuenta !== undefined && <span className="cuenta">{cuenta}</span>}
              </button>
            ))}
          </div>

          <div id="panel" role="tabpanel" aria-labelledby={`pestana-${vista}`}>
            {vista === 'requerimientos' && (
              <ul className="puntos">
                {a.requerimientos.map((r) => (
                  <Punto
                    key={r.id}
                    id={r.id}
                    titulo={r.titulo}
                    citas={r.citas}
                    duda={enDuda(r.citas, a.contradicciones)}
                    campos={[
                      { nombre: 'titulo', etiqueta: 'Título', valor: r.titulo, filas: 1 },
                      { nombre: 'historia', etiqueta: 'Historia de usuario', valor: r.historia, filas: 3 },
                      { nombre: 'criterios', etiqueta: 'Criterios de aceptación, uno por línea', valor: r.criterios.join('\n'), filas: 4 },
                    ]}
                    alGuardar={({ titulo, historia, criterios }) =>
                      cambiar({
                        requerimientos: a.requerimientos.map((otro) =>
                          otro.id === r.id
                            ? { ...otro, titulo, historia, criterios: criterios.split('\n').map((c) => c.trim()).filter(Boolean) }
                            : otro
                        ),
                      })
                    }
                    alQuitar={() => cambiar({ requerimientos: a.requerimientos.filter(({ id }) => id !== r.id) })}
                    {...comunes}
                  >
                    <p>{r.historia}</p>
                    <ul className="criterios">
                      {r.criterios.map((criterio) => (
                        <li key={criterio}>{criterio}</li>
                      ))}
                    </ul>
                  </Punto>
                ))}
              </ul>
            )}
            {vista === 'requerimientos' && !a.requerimientos.length && <p>No hay requerimientos en esta reunión.</p>}

            {vista === 'reglas' && (
              <ul className="puntos">
                {a.reglas.map((r) => (
                  <Punto
                    key={r.id}
                    id={r.id}
                    titulo={r.texto}
                    citas={r.citas}
                    duda={enDuda(r.citas, a.contradicciones)}
                    campos={[{ nombre: 'texto', etiqueta: 'Regla', valor: r.texto, filas: 3 }]}
                    alGuardar={({ texto }) => cambiar({ reglas: a.reglas.map((otra) => (otra.id === r.id ? { ...otra, texto } : otra)) })}
                    alQuitar={() => cambiar({ reglas: a.reglas.filter(({ id }) => id !== r.id) })}
                    {...comunes}
                  />
                ))}
              </ul>
            )}
            {vista === 'reglas' && !a.reglas.length && <p>No hay reglas de negocio en esta reunión.</p>}

            {vista === 'preguntas' && (
              <>
                {preguntas > 0 ? (
                  <button type="button" onClick={() => copiar(textoPreguntas(), 'Preguntas copiadas.')}>
                    Copiar preguntas
                  </button>
                ) : (
                  <p>No quedó nada por resolver.</p>
                )}
                <ul className="puntos">
                  {a.contradicciones.map((c) => (
                    <li key={c.tema + c.citaA.texto} className="punto">
                      <span className="estado" data-estado="Contradicción">
                        Contradicción
                      </span>
                      <h3>{c.pregunta}</h3>
                      <p>{c.detalle}</p>
                      <Citas citas={[c.citaA, c.citaB]} {...comunes} />
                    </li>
                  ))}
                  {a.pendientes.map((p) => (
                    <li key={p.pregunta} className="punto">
                      <span className="estado" data-estado="Por definir">
                        Por definir
                      </span>
                      <h3>{p.pregunta}</h3>
                      {p.responsable && <p>Puede responder: {p.responsable}</p>}
                      <Citas citas={p.citas} {...comunes} />
                    </li>
                  ))}
                </ul>
              </>
            )}

            {vista === 'proceso' && <Diagrama key="proceso" codigo={a.diagramas.proceso} nombre="Diagrama del proceso" />}
            {vista === 'datos' && <Diagrama key="datos" codigo={a.diagramas.datos} nombre="Diagrama del modelo de datos" />}

            {vista === 'transcripcion' && (
              <>
                {activa && (
                  <button type="button" className="volver" onClick={() => setVista(origen)}>
                    Volver a {vistas.find(({ id }) => id === origen)?.nombre}
                  </button>
                )}
                <Transcripcion lineas={a.lineas} citas={citas} activa={activa} />
              </>
            )}
          </div>
        </div>

        <aside aria-labelledby="titulo-transcripcion">
          <h2 id="titulo-transcripcion">Transcripción</h2>
          <div className="desliza" tabIndex={0} role="region" aria-labelledby="titulo-transcripcion">
            <Transcripcion lineas={a.lineas} citas={citas} activa={activa} />
          </div>
        </aside>
      </div>
    </div>
  );
}
