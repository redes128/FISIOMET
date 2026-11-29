// Estado compartido de la app y catálogos (profesionales, servicios, médicos, pacientes)
import { api, tiene } from './db.js';

export const S = { user: null, perfil: null, clinica: {}, cat: null };

export async function cargarCatalogos(force = false) {
  if (S.cat && !force) return S.cat;
  const seguro = p => p.catch(() => []);
  const [profesionales, servicios, medicos, pacientes, config] = await Promise.all([
    seguro(api.list('profesionales', { order: 'nombre' })),
    seguro(api.list('servicios', { order: 'nombre' })),
    seguro(api.list('medicos', { order: 'nombre' })),
    seguro(api.list('pacientes', { eq: { activo: true }, order: 'apellidos,nombres' })),
    seguro(api.list('config', { in: { clave: ['clinica'] } })),
  ]);
  S.clinica = config.find(c => c.clave === 'clinica')?.valor || {};
  const mapa = a => Object.fromEntries(a.map(x => [x.id, x]));
  S.cat = { profesionales, servicios, medicos, pacientes, P: mapa(profesionales), SV: mapa(servicios), M: mapa(medicos), PA: mapa(pacientes) };
  return S.cat;
}
export const invalidar = () => { S.cat = null; };
export const puede = m => tiene(S.perfil, m);
export const etiquetaPac = p => p ? `${p.codigo} · ${p.apellidos}, ${p.nombres}${p.ci ? ' · ' + p.ci : ''}` : '';
export const nombrePac = p => p ? `${p.nombres} ${p.apellidos}` : '';
export function opciones(extra = {}) {
  const c = S.cat;
  return {
    profesionales: c.profesionales.filter(p => p.activo !== false).map(p => [p.id, p.nombre]),
    servicios: c.servicios.filter(s => s.activo !== false).map(s => [s.id, `${s.nombre}${s.precio ? ' (Bs ' + s.precio + ')' : ''}`]),
    medicos: c.medicos.filter(m => m.activo !== false).map(m => [m.id, `${m.nombre}${m.especialidad ? ' · ' + m.especialidad : ''}`]),
    pacientes: c.pacientes.map(p => [p.id, etiquetaPac(p)]),
    ...extra,
  };
}
export async function log(accion) {
  try { await api.insert('bitacora', { fecha: new Date().toISOString(), usuario: S.perfil?.usuario || '-', accion }); } catch { /* opcional */ }
}
export const ir = h => { if (location.hash === h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; };
