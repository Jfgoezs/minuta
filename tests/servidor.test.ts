import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { migrar } from '../db/migrar';
import { DELETE as borrarProyecto, PUT as editar } from '../app/api/analisis/[id]/route';
import { POST as guardar } from '../app/api/analisis/route';
import { POST as analizar } from '../app/api/analizar/route';
import { DELETE as borrarCuenta, GET as cuenta } from '../app/api/cuenta/route';
import { POST as ingresar } from '../app/api/cuenta/ingreso/route';
import { POST as registrar } from '../app/api/cuenta/registro/route';
import { POST as salir } from '../app/api/cuenta/salida/route';
import { GET as limpiar } from '../app/api/cron/limpiar/route';
import { EJEMPLOS } from '../lib/ejemplos';
import { leerMensajes, type Mensaje } from '../lib/mensajes';
import { ErrorModelo } from '../lib/modelo';
import { consultar } from '../lib/servidor/bd';
import { ANALISIS_POR_DIA } from '../lib/servidor/limite';
import { leerProyecto, listarProyectos } from '../lib/servidor/proyectos';

const crearGemini = vi.hoisted(() => vi.fn());
vi.mock('../lib/gemini', () => ({ crearGemini }));

const { biblioteca } = EJEMPLOS;
const REUNION = biblioteca.lineas.map((l) => `${l.hablante}: ${l.texto}`).join('\n');
const ANA = { nombre: 'Ana', correo: 'ana@ejemplo.com', clave: 'una clave larga' };

type Opciones = { cuerpo?: unknown; cookie?: string; ip?: string; autorizacion?: string };
const pedir = (metodo: string, { cuerpo, cookie, ip = '1.1.1.1', autorizacion }: Opciones = {}) =>
  new NextRequest('http://localhost/api', {
    method: metodo,
    headers: { 'x-forwarded-for': ip, ...(cookie && { cookie }), ...(autorizacion && { authorization: autorizacion }) },
    body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
  });
const nada = undefined as unknown;
const en = (id: string) => ({ params: Promise.resolve({ id }) });
const cookieDe = (r: Response) => r.headers.get('set-cookie')?.split(';')[0] ?? '';

async function crearCuenta(datos = ANA) {
  const r = await registrar(pedir('POST', { cuerpo: datos }), nada);
  expect(r.status).toBe(201);
  return cookieDe(r);
}
const idDe = async (correo: string) => (await consultar<{ id: string }>('SELECT id FROM usuarios WHERE correo = $1', [correo]))[0].id;
async function crearProyecto(cookie: string) {
  const r = await guardar(pedir('POST', { cookie, cuerpo: biblioteca }), nada);
  expect(r.status).toBe(201);
  return (await r.json()).id as string;
}
async function pedirAnalisis(opciones: Opciones = {}) {
  const r = await analizar(pedir('POST', { cuerpo: { texto: REUNION }, ...opciones }), nada);
  if (!r.ok) return { estado: r.status, mensajes: [], error: (await r.json()).mensaje as string };
  const mensajes: Mensaje[] = [];
  for await (const mensaje of leerMensajes(r.body!)) mensajes.push(mensaje);
  return { estado: r.status, mensajes, error: '' };
}

beforeEach(async () => {
  await consultar('TRUNCATE usuarios, limites CASCADE');
  crearGemini.mockReset().mockReturnValue(async ({ esquema }: { esquema: { parse: (x: unknown) => unknown } }) => ({
    datos: esquema.parse({ ...biblioteca, relaciones: [], proceso: [] }),
    tokens: 1,
  }));
  vi.spyOn(console, 'error').mockImplementation(() => {});
});

it('las migraciones no se aplican dos veces', async () => {
  expect(await migrar(process.env.DATABASE_URL!)).toEqual([]);
});

describe('cuentas', () => {
  it('registra, reconoce la sesión y la cierra', async () => {
    const r = await registrar(pedir('POST', { cuerpo: { ...ANA, correo: ' ANA@Ejemplo.com ' } }), nada);
    expect(r.headers.get('set-cookie')).toMatch(/HttpOnly/i);
    const cookie = cookieDe(r);
    expect(await (await cuenta(pedir('GET', { cookie }), nada)).json()).toEqual({ nombre: 'Ana' });
    await salir(pedir('POST', { cookie }), nada);
    expect(await (await cuenta(pedir('GET', { cookie }), nada)).json()).toEqual({ nombre: null });
  });
  it('no guarda la contraseña ni el token en claro', async () => {
    const cookie = await crearCuenta();
    const guardado = JSON.stringify([await consultar('SELECT * FROM usuarios'), await consultar('SELECT * FROM sesiones')]);
    expect(guardado).not.toContain(ANA.clave);
    expect(guardado).not.toContain(cookie.split('=')[1]);
  });
  it('rechaza correos repetidos y datos inválidos', async () => {
    await crearCuenta();
    expect((await registrar(pedir('POST', { cuerpo: ANA }), nada)).status).toBe(409);
    expect((await registrar(pedir('POST', { cuerpo: { ...ANA, clave: 'corta' } }), nada)).status).toBe(400);
    expect((await registrar(pedir('POST', { cuerpo: { ...ANA, correo: 'x' } }), nada)).status).toBe(400);
  });
  it('da el mismo error si falla la clave o si el correo no existe', async () => {
    await crearCuenta();
    const mala = await ingresar(pedir('POST', { cuerpo: { correo: ANA.correo, clave: 'otra' } }), nada);
    const nadie = await ingresar(pedir('POST', { cuerpo: { correo: 'nadie@ejemplo.com', clave: 'otra' } }), nada);
    expect([mala.status, nadie.status]).toEqual([401, 401]);
    expect(await mala.json()).toEqual(await nadie.json());
    expect((await ingresar(pedir('POST', { cuerpo: ANA }), nada)).status).toBe(200);
  });
  it('frena los intentos repetidos contra un correo, aunque cambie la IP', async () => {
    const estados = [];
    for (let i = 0; i < 11; i++) estados.push((await ingresar(pedir('POST', { ip: `2.2.2.${i}`, cuerpo: ANA }), nada)).status);
    expect(estados.at(-2)).toBe(401);
    expect(estados.at(-1)).toBe(429);
  });
  it('una sesión vencida no sirve', async () => {
    const cookie = await crearCuenta();
    await consultar("UPDATE sesiones SET vence = now() - interval '1 second'");
    expect((await guardar(pedir('POST', { cookie, cuerpo: biblioteca }), nada)).status).toBe(401);
  });
  it('eliminar la cuenta borra todo lo suyo', async () => {
    const cookie = await crearCuenta();
    await crearProyecto(cookie);
    expect((await borrarCuenta(pedir('DELETE', { cookie }), nada)).status).toBe(200);
    for (const tabla of ['usuarios', 'sesiones', 'analisis']) expect(await consultar(`SELECT 1 FROM ${tabla}`)).toEqual([]);
  });
});

describe('proyectos', () => {
  it('guarda, edita, vuelve al original y elimina', async () => {
    const cookie = await crearCuenta();
    const id = await crearProyecto(cookie);
    const usuario = await idDe(ANA.correo);
    const editado = { ...biblioteca, titulo: 'Otro título' };
    expect((await editar(pedir('PUT', { cookie, cuerpo: editado }), en(id))).status).toBe(200);
    expect(await leerProyecto(usuario, id)).toEqual({ id, original: biblioteca, edicion: editado });
    expect(await listarProyectos(usuario)).toMatchObject([{ id, titulo: 'Otro título', requerimientos: 6, preguntas: 7 }]);
    await editar(pedir('PUT', { cookie, cuerpo: null }), en(id));
    expect((await leerProyecto(usuario, id))?.edicion).toBeNull();
    expect((await borrarProyecto(pedir('DELETE', { cookie }), en(id))).status).toBe(200);
    expect(await listarProyectos(usuario)).toEqual([]);
  });
  it('nadie puede ver, editar ni eliminar lo de otra persona', async () => {
    const id = await crearProyecto(await crearCuenta());
    const cookie = await crearCuenta({ ...ANA, correo: 'luis@ejemplo.com' });
    expect(await leerProyecto(await idDe('luis@ejemplo.com'), id)).toBeNull();
    expect((await editar(pedir('PUT', { cookie, cuerpo: null }), en(id))).status).toBe(404);
    expect((await borrarProyecto(pedir('DELETE', { cookie }), en(id))).status).toBe(404);
    expect(await leerProyecto(await idDe(ANA.correo), id)).not.toBeNull();
  });
  it('exige sesión, un id real y un análisis válido', async () => {
    expect((await guardar(pedir('POST', { cuerpo: biblioteca }), nada)).status).toBe(401);
    const cookie = await crearCuenta();
    expect((await editar(pedir('PUT', { cookie, cuerpo: null }), en("1' OR 1=1"))).status).toBe(404);
    expect((await guardar(pedir('POST', { cookie, cuerpo: { titulo: 'x' } }), nada)).status).toBe(400);
    expect((await guardar(pedir('POST', { cookie, cuerpo: 'x'.repeat(2_000_001) }), nada)).status).toBe(413);
  });
});

describe('analizar', () => {
  it('envía el avance y al final el análisis, sin guardarlo si no hay cuenta', async () => {
    const { mensajes } = await pedirAnalisis();
    expect(mensajes).toHaveLength(9);
    expect(mensajes.at(-1)).toMatchObject({ tipo: 'listo', id: null, analisis: { requerimientos: biblioteca.requerimientos } });
  });
  it('con sesión lo guarda en la cuenta', async () => {
    const { mensajes } = await pedirAnalisis({ cookie: await crearCuenta() });
    const [proyecto] = await listarProyectos(await idDe(ANA.correo));
    expect(mensajes.at(-1)).toMatchObject({ tipo: 'listo', id: proyecto.id });
  });
  it('rechaza una reunión vacía sin gastar el cupo', async () => {
    expect((await pedirAnalisis({ cuerpo: {} })).estado).toBe(400);
    expect((await pedirAnalisis({ cuerpo: { texto: 'hola' } })).estado).toBe(400);
    expect(await consultar('SELECT 1 FROM limites')).toEqual([]);
  });
  it('limita a cada visitante y da más a quien tiene cuenta', async () => {
    expect((await pedirAnalisis()).estado).toBe(200);
    expect(await pedirAnalisis()).toMatchObject({ estado: 429, error: expect.stringContaining('Crea una') });
    const cookie = await crearCuenta();
    const estados = [];
    for (let i = 0; i < 4; i++) estados.push((await pedirAnalisis({ cookie })).estado);
    expect(estados).toEqual([200, 200, 200, 429]);
  });
  it('respeta el cupo total aunque lleguen a la vez', async () => {
    const todas = await Promise.all(Array.from({ length: 14 }, (_, i) => pedirAnalisis({ ip: `3.3.3.${i}` })));
    expect(todas.filter(({ estado }) => estado === 200)).toHaveLength(ANALISIS_POR_DIA.total);
    expect(crearGemini).toHaveBeenCalledTimes(ANALISIS_POR_DIA.total);
  });
  it('si la IA falla repone el cupo y no muestra detalles internos', async () => {
    crearGemini.mockReturnValue(async () => {
      throw new ErrorModelo('cuota', 'detalle interno');
    });
    const { mensajes } = await pedirAnalisis();
    expect(mensajes.at(-1)).toMatchObject({ tipo: 'error', mensaje: expect.stringContaining('límite') });
    expect(JSON.stringify(mensajes)).not.toContain('interno');
    expect(await consultar('SELECT 1 FROM limites WHERE cuenta > 0')).toEqual([]);
  });
});

it('la limpieza exige el secreto y solo borra lo vencido', async () => {
  await crearCuenta();
  await consultar("INSERT INTO limites VALUES ('viejo', 1, now() - interval '1 minute')");
  vi.stubEnv('CRON_SECRET', '');
  expect((await limpiar(pedir('GET', { autorizacion: 'Bearer ' }), nada)).status).toBe(401);
  vi.stubEnv('CRON_SECRET', 'secreto');
  expect((await limpiar(pedir('GET'), nada)).status).toBe(401);
  expect(await (await limpiar(pedir('GET', { autorizacion: 'Bearer secreto' }), nada)).json()).toEqual({ sesiones: 0, limites: 1 });
  vi.unstubAllEnvs();
});
