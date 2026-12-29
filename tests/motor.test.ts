import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { analizar, type Avance } from '../lib/analizar';
import { verificarCita } from '../lib/citas';
import { diagramaDatos, diagramaProceso } from '../lib/diagramas';
import { type Analista, type Arquitecto, esquemaAnalista, esquemaRevisor, type Revisor } from '../lib/esquemas';
import { conRespaldo, ErrorModelo, type Modelo } from '../lib/modelo';
import { leerTranscripcion } from '../lib/transcripcion';

const REUNION = readFileSync('ejemplos/biblioteca.txt', 'utf8');
const lineas = leerTranscripcion(REUNION);

describe('leer la transcripción', () => {
  it('separa la hora y quién habla', () => {
    expect(leerTranscripcion('[00:12] Ana (Ventas): Hola a todos\n\n12:30 - Luis: Listo\nnota suelta')).toEqual([
      { numero: 1, hablante: 'Ana (Ventas)', texto: 'Hola a todos' },
      { numero: 2, hablante: 'Luis', texto: 'Listo' },
      { numero: 3, hablante: null, texto: 'nota suelta' },
    ]);
  });
});

describe('verificar citas', () => {
  it('acepta diferencias de mayúsculas, comillas y puntuación', () => {
    expect(verificarCita({ linea: 7, texto: '«son 15 días»' }, lineas)).not.toBeNull();
  });
  it('corrige la línea si la frase está en otra', () => {
    expect(verificarCita({ linea: 1, texto: 'Son 15 días' }, lineas)?.linea).toBe(7);
  });
  it.each([
    ['cifra cambiada', 'Son 20 días'],
    ['paráfrasis', 'El préstamo dura quince días'],
    ['palabra cortada', 'on 15 día'],
    ['una sola palabra', 'libro'],
    ['vacía', ''],
  ])('rechaza: %s', (_, texto) => {
    expect(verificarCita({ linea: 7, texto }, lineas)).toBeNull();
  });
});

const ANALISTA: Analista = {
  titulo: 'Biblioteca',
  resumen: 'Préstamos',
  actores: [],
  requerimientos: [
    { tipo: 'funcional', titulo: 'Registrar préstamos', historia: '', criterios: [], citas: [{ linea: 3, texto: 'Necesito registrar cada préstamo' }] },
    { tipo: 'funcional', titulo: 'Pagar con tarjeta', historia: '', criterios: [], citas: [{ linea: 3, texto: 'quiero pagar con tarjeta' }] },
    { tipo: 'no_funcional', titulo: 'Búsqueda rápida', historia: '', criterios: [], citas: [{ linea: 17, texto: 'en menos de dos segundos' }] },
  ],
  reglas: [{ texto: 'Copias de seguridad diarias', citas: [] }],
};
const quince = { linea: 7, texto: 'Son 15 días' };
const REVISOR: Revisor = {
  contradicciones: [
    { tema: 'Duración', detalle: '', pregunta: '', citaA: quince, citaB: { linea: 15, texto: 'el préstamo es de 8 días' } },
    { tema: 'Inventada', detalle: '', pregunta: '', citaA: quince, citaB: { linea: 15, texto: 'el préstamo es de 30 días' } },
    { tema: 'Repetida', detalle: '', pregunta: '', citaA: quince, citaB: quince },
  ],
  pendientes: [],
};
const ARQUITECTO: Arquitecto = {
  entidades: [{ nombre: 'Préstamo', atributos: ['fecha límite'] }, { nombre: 'Lector', atributos: ['nombre'] }],
  relaciones: [
    { desde: 'Lector', hacia: 'Préstamo', tipo: 'uno_a_muchos', descripcion: 'solicita' },
    { desde: 'Lector', hacia: 'Fantasma', tipo: 'uno_a_uno', descripcion: 'x' },
  ],
  proceso: [
    { id: 'end', tipo: 'inicio', texto: 'Pide un "libro"]', siguientes: [{ id: 'p2', condicion: null }, { id: 'nada', condicion: null }] },
    { id: 'p2', tipo: 'decision', texto: '¿Disponible?', siguientes: [{ id: 'end', condicion: 'No' }] },
  ],
};

const falso =
  (entradas: string[] = []): Modelo =>
  async (peticion) => {
    entradas.push(peticion.entrada);
    const esquema: unknown = peticion.esquema;
    const datos = esquema === esquemaAnalista ? ANALISTA : esquema === esquemaRevisor ? REVISOR : ARQUITECTO;
    return { datos: peticion.esquema.parse(datos), tokens: 10 };
  };

describe('analizar una reunión', () => {
  it('marca como suposición lo que no tiene una frase real', async () => {
    const r = await analizar(REUNION, falso());
    expect(r.requerimientos.map(({ id, conRespaldo }) => [id, conRespaldo])).toEqual([['RF-01', true], ['RF-02', false], ['RNF-01', true]]);
    expect(r.reglas[0]).toMatchObject({ id: 'RN-01', conRespaldo: false });
  });
  it('solo conserva contradicciones con dos frases reales y distintas', async () => {
    const r = await analizar(REUNION, falso());
    expect(r.contradicciones.map(({ tema }) => tema)).toEqual(['Duración']);
    expect(r.metricas).toEqual({ tokens: 30, citasTotales: 9, citasDescartadas: 2 });
  });
  it('informa el avance de cada agente y los llama una sola vez', async () => {
    const avances: Avance[] = [];
    const entradas: string[] = [];
    await analizar(REUNION, falso(entradas), (avance) => avances.push(avance));
    expect(avances.filter(({ estado }) => estado === 'listo').map(({ paso }) => paso).sort()).toEqual(['analista', 'arquitecto', 'revisor', 'verificador']);
    expect(entradas).toHaveLength(3);
  });
  it('rechaza textos vacíos o enormes antes de gastar cuota', async () => {
    const entradas: string[] = [];
    await expect(analizar('hola', falso(entradas))).rejects.toThrow('al menos dos líneas');
    await expect(analizar('a\n'.repeat(60_000), falso(entradas))).rejects.toThrow('demasiado larga');
    expect(entradas).toHaveLength(0);
  });
});

describe('modelo de respaldo', () => {
  const falla = (motivo: ErrorModelo['motivo']): Modelo => async () => {
    throw new ErrorModelo(motivo, motivo);
  };
  it('sigue con el siguiente si se agota la cuota o falla el servicio', async () => {
    const r = await analizar(REUNION, conRespaldo([falla('cuota'), falla('servicio'), falso()]));
    expect(r.titulo).toBe('Biblioteca');
  });
  it('avisa si se agotaron todos', async () => {
    await expect(analizar(REUNION, conRespaldo([falla('cuota'), falla('cuota')]))).rejects.toMatchObject({ motivo: 'cuota' });
  });
  it('con una clave mala no insiste', async () => {
    const entradas: string[] = [];
    await expect(analizar(REUNION, conRespaldo([falla('clave'), falso(entradas)]))).rejects.toMatchObject({ motivo: 'clave' });
    expect(entradas).toHaveLength(0);
  });
});

describe('diagramas', () => {
  it('limpia textos e ignora enlaces a pasos o entidades que no existen', () => {
    expect(diagramaProceso(ARQUITECTO.proceso)).toBe('flowchart TD\n  n1(["Pide un libro ]"])\n  n2{"¿Disponible?"}\n  n1 --> n2\n  n2 -->|"No"| n1');
    expect(diagramaDatos(ARQUITECTO)).toBe('erDiagram\n  Prestamo {\n    campo fecha_limite\n  }\n  Lector {\n    campo nombre\n  }\n  Lector ||--o{ Prestamo : "solicita"');
  });
});
