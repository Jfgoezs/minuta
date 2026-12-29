'use client';

import { type FormEvent, type ReactNode, useState } from 'react';
import type { Cita } from '@/lib/citas';

export type Campo = { nombre: string; etiqueta: string; valor: string; filas: number };

type Props = {
  id: string;
  titulo: string;
  citas: Cita[];
  duda: boolean;
  campos: Campo[];
  activa: Cita | null;
  alCitar: (cita: Cita) => void;
  alGuardar: (valores: Record<string, string>) => void;
  alQuitar: () => void;
  children?: ReactNode;
};

export function Citas({ citas, activa, alCitar }: Pick<Props, 'citas' | 'activa' | 'alCitar'>) {
  return (
    <ul className="citas">
      {citas.map((cita) => (
        <li key={`${cita.linea}-${cita.texto}`}>
          <button type="button" aria-pressed={activa === cita} onClick={() => alCitar(cita)}>
            <span className="numero">{cita.linea}</span>
            <q>{cita.texto}</q>
          </button>
        </li>
      ))}
    </ul>
  );
}

export function Punto({ id, titulo, citas, duda, campos, activa, alCitar, alGuardar, alQuitar, children }: Props) {
  const [editando, setEditando] = useState(false);

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    alGuardar(Object.fromEntries(new FormData(evento.currentTarget)) as Record<string, string>);
    setEditando(false);
  }

  if (editando) {
    return (
      <li className="punto">
        <form onSubmit={enviar}>
          {campos.map(({ nombre, etiqueta, valor, filas }, i) => (
            <label key={nombre}>
              {etiqueta}
              <textarea name={nombre} defaultValue={valor} rows={filas} required={i === 0} autoFocus={i === 0} />
            </label>
          ))}
          <div className="acciones">
            <button className="principal">Guardar cambios</button>
            <button type="button" onClick={() => setEditando(false)}>
              Cancelar
            </button>
          </div>
        </form>
      </li>
    );
  }

  const estado = !citas.length ? 'Suposición' : duda ? 'Por confirmar' : 'Con respaldo';
  return (
    <li className="punto">
      <div className="cabeza">
        <span className="codigo">{id}</span>
        <span className="estado" data-estado={estado}>
          {estado}
        </span>
      </div>
      <h3>{titulo}</h3>
      {children}
      {citas.length ? (
        <Citas citas={citas} activa={activa} alCitar={alCitar} />
      ) : (
        <p className="suave">Nadie lo dijo en la reunión. Confírmalo o quítalo.</p>
      )}
      <div className="menores">
        <button type="button" onClick={() => setEditando(true)} aria-label={`Editar ${id}`}>
          Editar
        </button>
        <button type="button" onClick={alQuitar} aria-label={`Quitar ${id}`}>
          Quitar
        </button>
      </div>
    </li>
  );
}
