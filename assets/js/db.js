// Capa de datos de Fisiomet: Supabase (producción) o DEMO (navegador, para probar sin configurar nada)
import { CONFIG, MODO_DEMO } from './config.js';
import { semilla } from './demo-data.js';

// ----------------------------------------------------------------------------- permisos
export const MODULOS = [
  { id: 'tablero', nombre: 'Tablero', icon: 'dashboard', desc: 'Resumen del día y del mes' },
  { id: 'agenda', nombre: 'Agenda', icon: 'calendar', desc: 'Citas, horarios y días sin atención' },
  { id: 'pacientes', nombre: 'Pacientes', icon: 'users', desc: 'Datos personales y de contacto' },
  { id: 'clinico', nombre: 'Historia clínica', icon: 'clipboard', desc: 'Fichas, sesiones SOAP, altas' },
  { id: 'archivos', nombre: 'Estudios', icon: 'folder', desc: 'Resonancias, radiografías, fotos' },
  { id: 'caja', nombre: 'Caja e ingresos', icon: 'cash', desc: 'Cobros y recibos' },
  { id: 'egresos', nombre: 'Gastos', icon: 'arrowUp', desc: 'Egresos del consultorio' },
  { id: 'cuentas', nombre: 'Cuentas por cobrar', icon: 'wallet', desc: 'Saldos y deudas de pacientes' },
  { id: 'medicos', nombre: 'Médicos aliados', icon: 'stethoscope', desc: 'Médicos que derivan pacientes' },
  { id: 'comisiones', nombre: 'Comisiones', icon: 'percent', desc: 'Lo que se debe pagar a cada médico' },
  { id: 'reportes', nombre: 'Reportes', icon: 'chart', desc: 'Finanzas y estadísticas' },
  { id: 'notificaciones', nombre: 'Avisos', icon: 'megaphone', desc: 'Enviar avisos a pacientes y médicos' },
  { id: 'solicitudes', nombre: 'Solicitudes', icon: 'inbox', desc: 'Reservas web y derivaciones' },
  { id: 'usuarios', nombre: 'Usuarios y permisos', icon: 'shield', desc: 'Cuentas y accesos' },
  { id: 'config', nombre: 'Configuración', icon: 'settings', desc: 'Consultorio, servicios, profesionales' },
  { id: 'bitacora', nombre: 'Bitácora', icon: 'history', desc: 'Quién hizo qué y cuándo' },
];
export const MODULOS_ROL = {
  admin: MODULOS.map(m => m.id),
  secretaria: ['tablero', 'agenda', 'pacientes', 'archivos', 'caja', 'cuentas', 'medicos', 'notificaciones', 'solicitudes'],
  contable: ['tablero', 'caja', 'egresos', 'cuentas', 'medicos', 'comisiones', 'reportes'],
  fisioterapeuta: ['tablero', 'agenda', 'pacientes', 'clinico', 'archivos', 'cuentas', 'notificaciones'],
  medico: [], paciente: [],
};
export const ROLES = {
  admin: 'Administrador', secretaria: 'Secretaría', contable: 'Contabilidad', fisioterapeuta: 'Fisioterapeuta',
  medico: 'Médico derivante', paciente: 'Paciente',
};
export function modulosDe(perfil) {
  if (!perfil) return [];
  if (perfil.rol === 'admin') return MODULOS_ROL.admin;
  return perfil.modulos || MODULOS_ROL[perfil.rol] || [];
}
export const tiene = (perfil, m) => modulosDe(perfil).includes(m);
export const emailDe = u => (u.includes('@') ? u : `${u}@${CONFIG.dominioUsuarios}`).trim().toLowerCase();

// ----------------------------------------------------------------------------- supabase
let _sb = null;
async function sb() {
  if (!_sb) {
    const m = await import('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm');
    _sb = m.createClient(CONFIG.supabaseUrl, CONFIG.supabaseAnonKey, { auth: { persistSession: true, autoRefreshToken: true } });
  }
  return _sb;
}
const fail = e => { const x = new Error(traducir(e?.message || String(e))); x.raw = e; throw x; };
function traducir(m) {
  if (/Invalid login/i.test(m)) return 'Usuario o contraseña incorrectos';
  if (/row-level security|permission denied/i.test(m)) return 'No tiene permiso para esta acción';
  if (/duplicate key/i.test(m)) return 'Ese registro ya existe';
  if (/Failed to fetch|NetworkError/i.test(m)) return 'Sin conexión a internet. Intente de nuevo.';
  return m;
}

const supa = {
  modo: 'supabase',
  async sesion() {
    const s = await sb();
    const { data } = await s.auth.getSession();
    if (!data.session) return null;
    const { data: perfil } = await s.from('perfiles').select('*').eq('id', data.session.user.id).maybeSingle();
    return perfil && perfil.activo ? { user: data.session.user, perfil } : null;
  },
  async login(usuario, clave) {
    const s = await sb();
    const { error } = await s.auth.signInWithPassword({ email: emailDe(usuario), password: clave });
    if (error) fail(error);
    const ses = await this.sesion();
    if (!ses) { await s.auth.signOut(); fail({ message: 'Su usuario está desactivado o no tiene perfil. Consulte al administrador.' }); }
    return ses;
  },
  async logout() { (await sb()).auth.signOut(); },
  async cambiarClave(actual, nueva) {
    const s = await sb();
    const { data } = await s.auth.getUser();
    const { error: e1 } = await s.auth.signInWithPassword({ email: data.user.email, password: actual });
    if (e1) fail({ message: 'La contraseña actual no es correcta' });
    const { error } = await s.auth.updateUser({ password: nueva });
    if (error) fail(error);
  },
  async list(t, o = {}) {
    const s = await sb();
    let q = s.from(t).select(o.select || '*');
    for (const [k, v] of Object.entries(o.eq || {})) q = v === null ? q.is(k, null) : q.eq(k, v);
    for (const [k, v] of Object.entries(o.neq || {})) q = q.neq(k, v);
    for (const [k, v] of Object.entries(o.gte || {})) q = q.gte(k, v);
    for (const [k, v] of Object.entries(o.lte || {})) q = q.lte(k, v);
    for (const [k, v] of Object.entries(o.in || {})) q = q.in(k, v);
    if (o.order) for (const p of o.order.split(',')) { const [c, d] = p.split('.'); q = q.order(c, { ascending: d !== 'desc', nullsFirst: false }); }
    q = q.limit(o.limit || 5000);
    const { data, error } = await q;
    if (error) fail(error);
    return data;
  },
  async get(t, id) {
    const { data, error } = await (await sb()).from(t).select('*').eq('id', id).maybeSingle();
    if (error) fail(error);
    return data;
  },
  async insert(t, row) {
    const { data, error } = await (await sb()).from(t).insert(row).select().single();
    if (error) fail(error);
    return data;
  },
  async insertPublic(t, row) { // sin devolver la fila (el visitante no puede leerla)
    const { error } = await (await sb()).from(t).insert(row);
    if (error) fail(error);
  },
  async update(t, id, patch) {
    const { data, error } = await (await sb()).from(t).update(patch).eq('id', id).select().single();
    if (error) fail(error);
    return data;
  },
  async upsertConfig(clave, valor) {
    const { error } = await (await sb()).from('config').upsert({ clave, valor });
    if (error) fail(error);
  },
  async remove(t, id) {
    const { error } = await (await sb()).from(t).delete().eq('id', id);
    if (error) fail(error);
  },
  async rpc(fn, args = {}) {
    const { data, error } = await (await sb()).rpc(fn, args);
    if (error) fail(error);
    return data;
  },
  async usuarioAdmin(payload) {
    const { data, error } = await (await sb()).functions.invoke('gestionar-usuario', { body: payload });
    if (error) {
      let msg = error.message;
      try { msg = (await error.context.json()).error || msg; } catch { /* */ }
      fail({ message: msg });
    }
    if (data?.error) fail({ message: data.error });
    return data;
  },
  async subir(ruta, file) {
    const { error } = await (await sb()).storage.from('estudios').upload(ruta, file, { upsert: false });
    if (error) fail(error);
  },
  async urlArchivo(ruta, descargar) {
    const { data, error } = await (await sb()).storage.from('estudios').createSignedUrl(ruta, 600, descargar ? { download: true } : undefined);
    if (error) fail(error);
    return data.signedUrl;
  },
  async borrarArchivo(ruta) { await (await sb()).storage.from('estudios').remove([ruta]); },
  async escuchar(tabla, filtro, cb) {
    const s = await sb();
    const ch = s.channel('rt-' + tabla + Math.random().toString(36).slice(2))
      .on('postgres_changes', { event: '*', schema: 'public', table: tabla, ...(filtro ? { filter: filtro } : {}) }, p => cb(p))
      .subscribe();
    return () => s.removeChannel(ch);
  },
  async guardarPush(sub) {
    const s = await sb();
    const { data } = await s.auth.getUser();
    const j = sub.toJSON();
    await s.from('push_subs').upsert({ user_id: data.user.id, endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth }, { onConflict: 'endpoint' });
  },
  // Página pública
  async publico() {
    const s = await sb();
    const [c, sv, eq, ci] = await Promise.all([
      s.from('config').select('*').in('clave', ['clinica', 'landing']),
      s.from('servicios').select('*').eq('activo', true).eq('publico', true).order('id'),
      s.from('v_equipo').select('*'),
      s.from('cierres').select('*').gte('fecha', new Date(Date.now() - 864e5 * 30).toISOString().slice(0, 10)).order('fecha'),
    ]);
    const cfg = Object.fromEntries((c.data || []).map(r => [r.clave, r.valor]));
    return { clinica: cfg.clinica || {}, landing: cfg.landing || {}, servicios: sv.data || [], equipo: eq.data || [], cierres: ci.data || [] };
  },
};

// ----------------------------------------------------------------------------- demo (localStorage)
const KEY = 'fisiomet_demo_v1';
const BUS = new EventTarget();
let D = null;
function cargar() {
  if (D) return D;
  try { D = JSON.parse(localStorage.getItem(KEY)); } catch { D = null; }
  if (!D || !D.pacientes) { D = semilla(); guardar(); }
  return D;
}
function guardar() { try { localStorage.setItem(KEY, JSON.stringify(D)); } catch (e) { console.warn('Demo: almacenamiento lleno', e); } }
window.addEventListener('storage', e => { if (e.key === KEY) { D = null; BUS.dispatchEvent(new Event('cambio')); } });
const hoyISO = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
const ahoraISO = () => new Date().toISOString();
const clone = x => JSON.parse(JSON.stringify(x));
function sesDemo() { try { return JSON.parse(sessionStorage.getItem('fisiomet_demo_sesion') || localStorage.getItem('fisiomet_demo_sesion')); } catch { return null; } }
function perfilDemo() { const s = sesDemo(); return s ? cargar().perfiles.find(p => p.id === s.uid && p.activo) : null; }
function exigir(m) { const p = perfilDemo(); if (!p || !tiene(p, m)) fail({ message: 'No tiene permiso para esta acción' }); }
function notificarUsuarios(filtro, titulo, cuerpo, tipo = 'info', enlace = '') {
  const d = cargar(); let n = 0;
  for (const p of d.perfiles.filter(x => x.activo && filtro(x))) {
    d.notificaciones.push({ id: ++d._seq.notificaciones, user_id: p.id, titulo, cuerpo, tipo, enlace, leida: false, creado: ahoraISO() });
    n++;
  }
  return n;
}
const fmtF = f => f ? f.split('-').reverse().join('/') : '';

// "triggers" equivalentes a los de schema.sql
const ANTES = {
  pacientes(r, d) { r.creado ||= ahoraISO(); r.activo ??= true; r.comision_tipo ||= 'ninguna'; r.comision_valor ??= 0; },
  pagos(r, d) {
    r.nro_recibo ||= ++d._seq.recibo; r.creado ||= ahoraISO(); r.comision_monto = 0; r.medico_id = null;
    const p = d.pacientes.find(x => x.id === Number(r.paciente_id));
    if (p && p.medico_id && p.comision_tipo === 'porcentaje') {
      r.medico_id = p.medico_id; r.comision_monto = Math.round((Number(r.monto) || 0) * (Number(p.comision_valor) || 0)) / 100;
    }
  },
  sesiones(r, d, nuevo) {
    const p = d.pacientes.find(x => x.id === Number(r.paciente_id));
    if (p && p.medico_id) {
      r.medico_id = p.medico_id;
      r.comision_monto = p.comision_tipo === 'fijo_sesion' ? Number(p.comision_valor) || 0 : 0;
      if (nuevo) {
        const total = d.sesiones.filter(s => s.paciente_id === p.id).length + 1;
        notificarUsuarios(u => u.medico_id === p.medico_id, 'Su paciente asistió a terapia',
          `${p.nombres} ${p.apellidos} realizó su sesión N° ${r.numero || total}` +
          (r.eva_antes != null && r.eva_despues != null ? ` · Dolor (EVA) ${r.eva_antes} → ${r.eva_despues}` : ''), 'sesion', '#/portal-medico');
      }
    }
    r.creado ||= ahoraISO();
  },
};
const DESPUES = {
  citas(r, d, viejo) {
    if (!r.paciente_id) return;
    const p = d.pacientes.find(x => x.id === Number(r.paciente_id));
    let txt = null;
    if (!viejo) txt = `Cita programada para el ${fmtF(r.fecha)} a las ${r.hora}`;
    else if (r.estado !== viejo.estado && r.estado === 'Cancelada') txt = `Su cita del ${fmtF(r.fecha)} fue cancelada. Escríbanos para reprogramar.`;
    else if (r.estado !== viejo.estado && r.estado === 'Confirmada') txt = `Cita confirmada: ${fmtF(r.fecha)} ${r.hora}`;
    else if (r.fecha !== viejo.fecha || r.hora !== viejo.hora) txt = `Su cita cambió al ${fmtF(r.fecha)} a las ${r.hora}`;
    if (txt) notificarUsuarios(u => u.paciente_id === p?.id, 'Fisiomet · Su cita', txt, 'cita', '#/portal');
    if (viejo && r.estado === 'No asistió' && viejo.estado !== 'No asistió' && p?.medico_id) {
      notificarUsuarios(u => u.medico_id === p.medico_id, 'Inasistencia de su paciente',
        `${p.nombres} ${p.apellidos} no asistió a su cita del ${fmtF(r.fecha)}`, 'alerta', '#/portal-medico');
    }
  },
};
const PUBLICAS = { cita_web: true };

function aplicar(rows, o) {
  let r = rows.slice();
  const eqv = (a, b) => (a ?? null) === (b ?? null) || String(a) === String(b);
  for (const [k, v] of Object.entries(o.eq || {})) r = r.filter(x => v === null ? x[k] == null : eqv(x[k], v));
  for (const [k, v] of Object.entries(o.neq || {})) r = r.filter(x => !eqv(x[k], v));
  for (const [k, v] of Object.entries(o.gte || {})) r = r.filter(x => x[k] != null && x[k] >= v);
  for (const [k, v] of Object.entries(o.lte || {})) r = r.filter(x => x[k] != null && x[k] <= v);
  for (const [k, v] of Object.entries(o.in || {})) r = r.filter(x => v.map(String).includes(String(x[k])));
  if (o.order) {
    const parts = o.order.split(',').map(p => p.split('.'));
    r.sort((a, b) => {
      for (const [c, d] of parts) {
        const x = a[c] ?? '', y = b[c] ?? '';
        if (x < y) return d === 'desc' ? 1 : -1;
        if (x > y) return d === 'desc' ? -1 : 1;
      }
      return 0;
    });
  }
  return o.limit ? r.slice(0, o.limit) : r;
}

const demo = {
  modo: 'demo',
  async sesion() { const p = perfilDemo(); return p ? { user: { id: p.id, email: emailDe(p.usuario) }, perfil: clone(p) } : null; },
  async login(usuario, clave, recordar = true) {
    const d = cargar();
    const a = d.auth.find(x => x.email === emailDe(usuario) && x.clave === clave);
    const p = a && d.perfiles.find(x => x.id === a.id);
    if (!a || !p) fail({ message: 'Usuario o contraseña incorrectos' });
    if (!p.activo) fail({ message: 'Su usuario está desactivado. Consulte al administrador.' });
    (recordar ? localStorage : sessionStorage).setItem('fisiomet_demo_sesion', JSON.stringify({ uid: p.id }));
    return this.sesion();
  },
  async logout() { localStorage.removeItem('fisiomet_demo_sesion'); sessionStorage.removeItem('fisiomet_demo_sesion'); },
  async cambiarClave(actual, nueva) {
    const d = cargar(); const p = perfilDemo(); const a = d.auth.find(x => x.id === p.id);
    if (a.clave !== actual) fail({ message: 'La contraseña actual no es correcta' });
    a.clave = nueva; guardar();
  },
  async list(t, o = {}) { return clone(aplicar(cargar()[t] || [], o)); },
  async get(t, id) { return clone((cargar()[t] || []).find(x => String(x.id) === String(id)) || null); },
  async insert(t, row) {
    const d = cargar();
    d[t] ||= []; d._seq[t] ||= d[t].reduce((m, x) => Math.max(m, x.id || 0), 0);
    const r = { ...row, id: ++d._seq[t] };
    if (!('creado' in r) && t !== 'config') r.creado = ahoraISO();
    ANTES[t]?.(r, d, true);
    if (t === 'pacientes' && !r.codigo) r.codigo = 'P-' + String(r.id).padStart(4, '0');
    d[t].push(r); DESPUES[t]?.(r, d, null); guardar(); BUS.dispatchEvent(new Event('cambio'));
    return clone(r);
  },
  async insertPublic(t, row) { if (t === 'solicitudes' && !PUBLICAS[row.tipo] && !perfilDemo()) fail({ message: 'No permitido' }); await this.insert(t, { estado: 'Nueva', ...row }); },
  async update(t, id, patch) {
    const d = cargar(); const r = d[t].find(x => String(x.id) === String(id));
    if (!r) fail({ message: 'Registro no encontrado' });
    const viejo = clone(r); Object.assign(r, patch); ANTES[t]?.(r, d, false); DESPUES[t]?.(r, d, viejo);
    guardar(); BUS.dispatchEvent(new Event('cambio'));
    return clone(r);
  },
  async upsertConfig(clave, valor) {
    const d = cargar(); const r = d.config.find(x => x.clave === clave);
    if (r) r.valor = valor; else d.config.push({ clave, valor });
    guardar();
  },
  async remove(t, id) { const d = cargar(); d[t] = d[t].filter(x => String(x.id) !== String(id)); guardar(); BUS.dispatchEvent(new Event('cambio')); },
  async rpc(fn, a = {}) {
    const d = cargar(); const yo = perfilDemo();
    if (fn === 'notificar') {
      exigir('notificaciones');
      const conCita = new Set(d.citas.filter(c => c.fecha >= a.desde && c.fecha <= (a.hasta || a.desde) && ['Programada', 'Confirmada'].includes(c.estado)).map(c => c.paciente_id));
      const f = {
        paciente: u => String(u.paciente_id) === String(a.ref), usuario: u => u.id === a.ref,
        todos_pacientes: u => u.rol === 'paciente', medicos: u => u.rol === 'medico',
        personal: u => ['admin', 'secretaria', 'contable', 'fisioterapeuta'].includes(u.rol),
        pacientes_fecha: u => u.rol === 'paciente' && conCita.has(u.paciente_id),
      }[a.destino];
      const n = notificarUsuarios(f, a.titulo, a.cuerpo, 'aviso'); guardar(); BUS.dispatchEvent(new Event('cambio'));
      return n;
    }
    if (fn === 'portal_paciente') {
      if (!yo || yo.rol !== 'paciente') fail({ message: 'No es un usuario paciente' });
      const pid = yo.paciente_id; const prof = id => d.profesionales.find(x => x.id === id)?.nombre;
      const p = d.pacientes.find(x => x.id === pid);
      return clone({
        paciente: { id: p.id, codigo: p.codigo, nombres: p.nombres, apellidos: p.apellidos, telefono: p.telefono, email: p.email, idioma: p.idioma },
        citas: aplicar(d.citas.filter(c => c.paciente_id === pid), { order: 'fecha.desc,hora.desc' })
          .map(c => ({ id: c.id, fecha: c.fecha, hora: c.hora, estado: c.estado, lugar: c.lugar, motivo: c.motivo, profesional: prof(c.profesional_id) })),
        sesiones: aplicar(d.sesiones.filter(s => s.paciente_id === pid), { order: 'fecha,id' })
          .map(s => ({ fecha: s.fecha, numero: s.numero, eva_antes: s.eva_antes, eva_despues: s.eva_despues, nota: s.nota_paciente, profesional: prof(s.profesional_id), tecnicas: s.datos?.tecnicas })),
        tratamientos: aplicar(d.fichas.filter(f => f.paciente_id === pid), { order: 'fecha.desc' }).map(f => ({
          fecha: f.fecha, motivo: f.motivo, estado: f.estado, diagnostico: f.diagnostico_fisio, sesiones_indicadas: f.datos?.sesiones_indicadas,
          frecuencia: f.datos?.frecuencia, objetivos: f.datos?.objetivos_corto, indicaciones: f.datos?.indicaciones_casa })),
        cargos: aplicar(d.cargos.filter(c => c.paciente_id === pid), { order: 'fecha.desc' }).map(c => ({ fecha: c.fecha, descripcion: c.descripcion, total: c.total })),
        pagos: aplicar(d.pagos.filter(c => c.paciente_id === pid), { order: 'fecha.desc' }).map(c => ({ fecha: c.fecha, nro: c.nro_recibo, concepto: c.concepto, monto: c.monto, metodo: c.metodo })),
        cierres: d.cierres.filter(c => c.publico && (c.hasta || c.fecha) >= hoyISO()),
      });
    }
    if (fn === 'portal_medico') {
      if (!yo || yo.rol !== 'medico') fail({ message: 'No es un usuario médico' });
      const mid = yo.medico_id; const m = d.medicos.find(x => x.id === mid);
      const sum = (a, k) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);
      const pacientes = d.pacientes.filter(p => p.medico_id === mid).map(p => {
        const ses = aplicar(d.sesiones.filter(s => s.paciente_id === p.id), { order: 'fecha,id' });
        const f = aplicar(d.fichas.filter(x => x.paciente_id === p.id && x.visible_medico !== false), { order: 'fecha.desc' })[0];
        const prox = aplicar(d.citas.filter(c => c.paciente_id === p.id && c.fecha >= hoyISO() && ['Programada', 'Confirmada'].includes(c.estado)), { order: 'fecha,hora' })[0];
        return {
          id: p.id, codigo: p.codigo, nombre: `${p.nombres} ${p.apellidos}`, desde: (p.creado || '').slice(0, 10),
          comision_tipo: p.comision_tipo, comision_valor: p.comision_valor, sesiones: ses.length, ultima: ses.at(-1)?.fecha || null,
          proxima: prox ? `${prox.fecha} ${prox.hora}` : null, faltas: d.citas.filter(c => c.paciente_id === p.id && c.estado === 'No asistió').length,
          eva: ses.map(s => [s.fecha, s.eva_antes, s.eva_despues]),
          tratamiento: f ? { estado: f.estado, motivo: f.motivo, diagnostico: f.diagnostico_fisio, indicadas: f.datos?.sesiones_indicadas, plan: f.datos?.plan_tecnicas, alta: f.alta } : null,
          evoluciones: ses.slice(-5).reverse().map(s => ({ fecha: s.fecha, numero: s.numero, texto: s.datos?.evolucion })),
          comision: sum(d.pagos.filter(x => x.paciente_id === p.id && x.medico_id === mid), 'comision_monto') + sum(ses.filter(s => s.medico_id === mid), 'comision_monto'),
        };
      }).sort((a, b) => (b.ultima || '').localeCompare(a.ultima || ''));
      return clone({
        medico: m, pacientes,
        comision_total: sum(d.pagos.filter(x => x.medico_id === mid), 'comision_monto') + sum(d.sesiones.filter(x => x.medico_id === mid), 'comision_monto'),
        liquidado: sum(d.liquidaciones.filter(x => x.medico_id === mid), 'monto'),
        liquidaciones: aplicar(d.liquidaciones.filter(x => x.medico_id === mid), { order: 'fecha.desc' }),
      });
    }
    fail({ message: 'Función no disponible: ' + fn });
  },
  async usuarioAdmin(b) {
    exigir('usuarios');
    const d = cargar(); const usuario = String(b.usuario || '').trim().toLowerCase();
    const perfil = { usuario, nombre: b.nombre, rol: b.rol, modulos: b.modulos ?? null, telefono: b.telefono ?? null,
      profesional_id: b.profesional_id ?? null, medico_id: b.medico_id ?? null, paciente_id: b.paciente_id ?? null, activo: b.activo !== false };
    if (b.accion === 'crear') {
      if (!usuario || !b.clave || b.clave.length < 6) fail({ message: 'Usuario y contraseña (6+ caracteres) obligatorios' });
      if (d.auth.some(a => a.email === emailDe(usuario))) fail({ message: 'Ese usuario ya existe' });
      const id = 'u-' + Math.random().toString(36).slice(2, 10);
      d.auth.push({ id, email: emailDe(usuario), clave: b.clave });
      d.perfiles.push({ id, ...perfil, creado: ahoraISO() }); guardar(); return { id };
    }
    if (b.accion === 'editar') {
      const a = d.auth.find(x => x.id === b.id); const p = d.perfiles.find(x => x.id === b.id);
      a.email = emailDe(usuario); if (b.clave) a.clave = b.clave; Object.assign(p, perfil); guardar(); return { id: b.id };
    }
    if (b.accion === 'eliminar') { d.auth = d.auth.filter(x => x.id !== b.id); d.perfiles = d.perfiles.filter(x => x.id !== b.id); guardar(); return { ok: true }; }
  },
  async subir(ruta, file) {
    if (file.size > 1.5e6) { cargar()._archivos ||= {}; cargar()._archivos[ruta] = null; return; }
    const url = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(fr.result); fr.readAsDataURL(file); });
    cargar()._archivos ||= {}; cargar()._archivos[ruta] = url; guardar();
  },
  async urlArchivo(ruta) {
    const u = cargar()._archivos?.[ruta];
    if (!u) fail({ message: 'En modo demo solo se guardan archivos menores a 1,5 MB. Con Supabase se guardan todos.' });
    return u;
  },
  async borrarArchivo(ruta) { delete cargar()._archivos?.[ruta]; guardar(); },
  async escuchar(tabla, filtro, cb) { const f = () => cb({}); BUS.addEventListener('cambio', f); return () => BUS.removeEventListener('cambio', f); },
  async guardarPush() { /* en demo no hay servidor push */ },
  async publico() {
    const d = cargar(); const cfg = Object.fromEntries(d.config.map(r => [r.clave, r.valor]));
    return clone({ clinica: cfg.clinica || {}, landing: cfg.landing || {}, servicios: d.servicios.filter(s => s.activo && s.publico !== false),
      equipo: d.profesionales.filter(p => p.activo), cierres: d.cierres.filter(c => c.publico && (c.hasta || c.fecha) >= hoyISO()) });
  },
  reiniciar() { localStorage.removeItem(KEY); D = null; cargar(); },
};

export const api = MODO_DEMO ? demo : supa;
export { MODO_DEMO };
