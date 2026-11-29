// Fisiomet Gestión · aplicación (personal, médicos derivantes y pacientes)
import { api, MODULOS, ROLES, modulosDe, MODO_DEMO } from './db.js';
import { CONFIG } from './config.js';
import { icon } from './icons.js';
import { esc, $, $$, toast, errorToast, panel, hace, iniciarTema, alternarTema, avatar } from './ui.js';
import { S, cargarCatalogos, puede, ir, invalidar } from './ctx.js';
import * as C from './v-clinica.js';
import * as F from './v-finanzas.js';
import * as A from './v-admin.js';
import * as PT from './v-portales.js';

iniciarTema();
const raiz = $('#app');

// ------------------------------------------------------------------ rutas
const RUTAS = [
  [/^tablero$/, 'tablero', A.tablero, 'Tablero'],
  [/^agenda$/, 'agenda', C.agenda, 'Agenda'],
  [/^pacientes$/, 'pacientes', C.pacientes, 'Pacientes'],
  [/^paciente\/(\d+)$/, 'pacientes', C.paciente, 'Paciente'],
  [/^caja$/, 'caja', F.caja, 'Caja'],
  [/^gastos$/, 'egresos', F.gastos, 'Gastos'],
  [/^cuentas$/, 'cuentas', F.cuentas, 'Cuentas por cobrar'],
  [/^medicos$/, 'medicos', F.medicos, 'Médicos aliados'],
  [/^medico\/(\d+)$/, 'medicos', F.medico, 'Médico'],
  [/^comisiones$/, 'comisiones', F.comisiones, 'Comisiones'],
  [/^reportes$/, 'reportes', F.reportes, 'Reportes'],
  [/^solicitudes$/, 'solicitudes', A.solicitudes, 'Solicitudes'],
  [/^avisos$/, 'notificaciones', A.avisos, 'Avisos y días sin atención'],
  [/^usuarios$/, 'usuarios', A.usuarios, 'Usuarios y permisos'],
  [/^config$/, 'config', A.config, 'Configuración'],
  [/^bitacora$/, 'bitacora', A.bitacora, 'Bitácora'],
  [/^perfil$/, null, A.perfil, 'Mi cuenta'],
  [/^notificaciones$/, null, A.misNotificaciones, 'Notificaciones'],
  [/^portal$/, 'rol:paciente', PT.portalPaciente, 'Mi tratamiento'],
  [/^portal-medico$/, 'rol:medico', PT.portalMedico, 'Mis pacientes'],
];
const NAV_RUTA = { tablero: 'tablero', agenda: 'agenda', pacientes: 'pacientes', caja: 'caja', egresos: 'gastos', cuentas: 'cuentas', medicos: 'medicos',
  comisiones: 'comisiones', reportes: 'reportes', solicitudes: 'solicitudes', notificaciones: 'avisos', usuarios: 'usuarios', config: 'config', bitacora: 'bitacora' };

function inicioDe(p) {
  if (p.rol === 'paciente') return '#/portal';
  if (p.rol === 'medico') return '#/portal-medico';
  const m = modulosDe(p).find(x => NAV_RUTA[x]);
  return m ? '#/' + NAV_RUTA[m] : '#/perfil';
}

// ------------------------------------------------------------------ login
function pantallaLogin(msg = '') {
  document.title = 'Ingresar · Fisiomet';
  raiz.innerHTML = `<div class="login-wrap">
    <div class="login-arte" aria-hidden="true"><div class="orb o1"></div><div class="orb o2"></div>
      <img src="assets/img/logo-mark.png" alt="" class="login-mark"><h2>Fisiomet Gestión</h2>
      <p>Pacientes, agenda, caja, médicos aliados y la app del paciente, en un solo lugar.</p>
      <ul><li>${icon('shield', 'sm')} Cada usuario ve solo lo que le corresponde</li><li>${icon('smartphone', 'sm')} Funciona en celular, tablet y computadora</li>
      <li>${icon('bell', 'sm')} Notificaciones a pacientes y médicos</li></ul></div>
    <form class="login-card card" id="flogin" autocomplete="on">
      <a href="index.html" class="volver">${icon('arrowLeft', 'sm')} Volver a la página</a>
      <img src="assets/img/logo.png" alt="Fisiomet" class="login-logo">
      <h1>Bienvenido</h1><p class="muted">Ingrese con el usuario y la contraseña que le dio el consultorio.</p>
      ${msg ? `<div class="alerta bad">${esc(msg)}</div>` : ''}
      <label class="field"><span>Usuario o correo</span><input name="usuario" autocomplete="username" required autocapitalize="none" spellcheck="false"></label>
      <label class="field"><span>Contraseña</span><div class="pass"><input name="clave" type="password" autocomplete="current-password" required>
        <button type="button" class="btn icon ghost" data-ver aria-label="Mostrar contraseña">${icon('eye')}</button></div></label>
      <label class="check-line"><input type="checkbox" name="recordar" checked> <span>Mantener la sesión en este dispositivo</span></label>
      <button class="btn block" type="submit">${icon('login')} Ingresar</button>
      <p class="small muted center">¿Olvidó su contraseña? Pídale al consultorio que la restablezca.</p>
      ${MODO_DEMO ? `<div class="demo-box"><b>${icon('sparkles', 'sm')} Modo demostración</b><p class="small">Pruebe cada tipo de usuario (contraseña <code>demo123</code>; admin: <code>admin123</code>):</p>
        <div class="demo-users">${[['admin', 'admin123', 'Administrador'], ['secretaria', 'demo123', 'Secretaría'], ['contable', 'demo123', 'Contabilidad'], ['fisio', 'demo123', 'Fisioterapeuta'], ['medico', 'demo123', 'Médico'], ['paciente', 'demo123', 'Paciente']]
          .map(([u, c, n]) => `<button type="button" class="chip brand" data-demo="${u}|${c}">${n}</button>`).join('')}</div></div>` : ''}
    </form></div>`;
  const f = $('#flogin');
  $('[data-ver]', f).onclick = () => { const i = f.clave; i.type = i.type === 'password' ? 'text' : 'password'; };
  $$('[data-demo]', f).forEach(b => b.onclick = () => { const [u, c] = b.dataset.demo.split('|'); f.usuario.value = u; f.clave.value = c; f.requestSubmit(); });
  f.onsubmit = async e => {
    e.preventDefault();
    const b = $('button[type=submit]', f); b.disabled = true;
    try {
      const s = await api.login(f.usuario.value, f.clave.value, f.recordar.checked);
      await entrar(s);
    } catch (err) { pantallaLogin(err.message); }
  };
  setTimeout(() => f.usuario.focus(), 50);
}

// ------------------------------------------------------------------ estructura
async function entrar(s) {
  S.user = s.user; S.perfil = s.perfil;
  if (!['paciente', 'medico'].includes(S.perfil.rol)) await cargarCatalogos(true);
  else {
    try { const pub = await api.publico(); S.clinica = pub.clinica; } catch { /* */ }
  }
  shell();
  if (!location.hash || location.hash === '#/' || location.hash === '#') location.hash = inicioDe(S.perfil);
  else navegar();
  escucharNotificaciones();
}

function navItems() {
  const p = S.perfil;
  if (p.rol === 'paciente') return [['#/portal', 'heart', 'Mi tratamiento'], ['#/notificaciones', 'bell', 'Avisos'], ['#/perfil', 'user', 'Mi cuenta']];
  if (p.rol === 'medico') return [['#/portal-medico', 'users', 'Mis pacientes'], ['#/notificaciones', 'bell', 'Avisos'], ['#/perfil', 'user', 'Mi cuenta']];
  const orden = ['tablero', 'agenda', 'pacientes', 'solicitudes', 'caja', 'egresos', 'cuentas', 'comisiones', 'reportes', 'medicos', 'notificaciones', 'usuarios', 'config', 'bitacora'];
  return orden.filter(id => NAV_RUTA[id] && puede(id)).map(id => MODULOS.find(m => m.id === id)).map(m => ['#/' + NAV_RUTA[m.id], m.icon, m.nombre]);
}

function shell() {
  const items = navItems(); const p = S.perfil;
  const grupos = { tablero: 'Día a día', agenda: 'Día a día', pacientes: 'Día a día', solicitudes: 'Día a día', caja: 'Finanzas', gastos: 'Finanzas', cuentas: 'Finanzas',
    comisiones: 'Finanzas', reportes: 'Finanzas', medicos: 'Red médica', avisos: 'Comunicación', usuarios: 'Administración', config: 'Administración', bitacora: 'Administración' };
  let ult = '';
  const navHTML = items.map(([h, ic, n]) => {
    const g = grupos[h.slice(2)] || ''; const t = g && g !== ult ? `<div class="nav-grupo">${g}</div>` : ''; if (g) ult = g;
    return `${t}<a href="${h}" class="nav-a" data-ruta="${h}">${icon(ic)}<span>${esc(n)}</span>${h === '#/solicitudes' ? '<b class="badge" id="b-sol" hidden></b>' : ''}</a>`;
  }).join('');
  const movil = items.slice(0, 4);
  raiz.innerHTML = `<div class="shell">
    <aside class="side" id="side">
      <a class="marca" href="index.html" title="Ir a la página web"><img src="assets/img/logo-mark.png" alt=""><div><b>Fisiomet</b><small>Gestión</small></div></a>
      <nav class="nav">${navHTML}</nav>
      <div class="side-pie">
        ${MODO_DEMO ? `<div class="demo-pill">${icon('sparkles', 'sm')} Modo demo</div>` : ''}
        <a href="#/perfil" class="yo">${avatar(p.nombre)}<div><b>${esc(p.nombre)}</b><small>${esc(ROLES[p.rol])}</small></div></a>
      </div>
    </aside>
    <div class="side-velo" id="velo"></div>
    <div class="main">
      <header class="top">
        <button class="btn icon ghost solo-movil" id="bmenu" aria-label="Menú">${icon('menu')}</button>
        <h1 id="titulo">Fisiomet</h1>
        ${puede('pacientes') ? `<div class="buscar" id="buscar">${icon('search', 'sm')}<input placeholder="Buscar paciente…" aria-label="Buscar paciente"><div class="buscar-res" hidden></div></div>` : '<div class="flex1"></div>'}
        <button class="btn icon ghost" id="btema" aria-label="Cambiar tema">${icon('moon')}</button>
        <button class="btn icon ghost campana" id="bcampana" aria-label="Notificaciones">${icon('bell')}<b class="badge" id="b-not" hidden></b></button>
        <button class="btn icon ghost" id="bsalir" aria-label="Cerrar sesión" title="Cerrar sesión">${icon('logout')}</button>
      </header>
      <main id="vista" tabindex="-1"></main>
    </div>
    <nav class="tabbar">${movil.map(([h, ic, n]) => `<a href="${h}" data-ruta="${h}">${icon(ic)}<span>${esc(['paciente', 'medico'].includes(p.rol) ? n.replace(/^Mi(s)? (.)/, (_, s, c) => c.toUpperCase()) : n.split(' ')[0])}</span></a>`).join('')}
      ${items.length > 4 ? `<button id="bmas">${icon('more')}<span>Más</span></button>` : ''}</nav>
  </div>`;
  const abrir = v => { $('#side').classList.toggle('abierto', v); $('#velo').classList.toggle('on', v); };
  $('#bmenu').onclick = () => abrir(true); $('#velo').onclick = () => abrir(false);
  $('#bmas') && ($('#bmas').onclick = () => abrir(true));
  $$('.nav-a').forEach(a => a.addEventListener('click', () => abrir(false)));
  $('#btema').onclick = () => { alternarTema(); };
  $('#bsalir').onclick = async () => { await api.logout(); S.perfil = null; invalidar(); location.hash = ''; pantallaLogin(); };
  $('#bcampana').onclick = () => panelNotificaciones();
  const b = $('#buscar');
  if (b) {
    const inp = $('input', b), res = $('.buscar-res', b);
    inp.addEventListener('input', () => {
      const t = inp.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      if (t.length < 2) { res.hidden = true; return; }
      const n = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      const r = S.cat.pacientes.filter(p => n(`${p.nombres} ${p.apellidos} ${p.apellidos} ${p.nombres} ${p.ci} ${p.codigo} ${p.telefono}`).includes(t)).slice(0, 8);
      res.innerHTML = r.length ? r.map(p => `<a href="#/paciente/${p.id}">${avatar(p.nombres + ' ' + p.apellidos)}<div><b>${esc(p.nombres)} ${esc(p.apellidos)}</b><small>${esc(p.codigo)} · ${esc(p.telefono || '')}</small></div></a>`).join('')
        : `<div class="muted small pad">Sin resultados. ${puede('pacientes') ? '<a href="#/pacientes?nuevo=1">Registrar paciente nuevo</a>' : ''}</div>`;
      res.hidden = false;
    });
    res.addEventListener('click', () => { res.hidden = true; inp.value = ''; });
    document.addEventListener('click', e => { if (!b.contains(e.target)) res.hidden = true; });
    document.addEventListener('keydown', e => { if (e.key === '/' && !/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)) { e.preventDefault(); inp.focus(); } });
  }
  contarSolicitudes();
}

async function navegar() {
  if (!S.perfil) return;
  const [ruta, qs] = location.hash.replace(/^#\/?/, '').split('?');
  const params = Object.fromEntries(new URLSearchParams(qs || ''));
  const r = RUTAS.find(([re]) => re.test(ruta));
  const vista = $('#vista');
  if (!r) { location.hash = inicioDe(S.perfil); return; }
  const [re, mod, fn, titulo] = r;
  const permitido = !mod || (mod.startsWith('rol:') ? S.perfil.rol === mod.slice(4) : puede(mod));
  $$('[data-ruta]').forEach(a => {
    const k = a.dataset.ruta.slice(2);
    a.classList.toggle('activo', ruta === k || (k.endsWith('s') && ruta.startsWith(k.slice(0, -1) + '/')));
  });
  $('#titulo').textContent = titulo;
  document.title = titulo + ' · Fisiomet';
  if (!permitido) {
    vista.innerHTML = `<div class="vacio grande">${icon('lock', 'xl')}<h2>Sin acceso</h2><p>Su usuario no tiene permiso para ver esta sección. Pídale acceso al administrador.</p><a class="btn" href="${inicioDe(S.perfil)}">Ir al inicio</a></div>`;
    return;
  }
  vista.onclick = null; vista.onsubmit = null; vista.onchange = null;
  vista.innerHTML = '<div class="cargando"><span></span><span></span><span></span></div>';
  try { await fn(vista, re.exec(ruta).slice(1), params); }
  catch (e) { console.error(e); vista.innerHTML = `<div class="vacio grande">${icon('alert', 'xl')}<h2>No se pudo cargar</h2><p>${esc(e.message)}</p><button class="btn" onclick="location.reload()">Reintentar</button></div>`; }
  vista.focus({ preventScroll: true });
  window.scrollTo(0, 0);
}
addEventListener('hashchange', navegar);

// ------------------------------------------------------------------ notificaciones
let notifs = [];
async function cargarNotificaciones() {
  if (!S.user) return;
  try { notifs = await api.list('notificaciones', { eq: { user_id: S.user.id }, order: 'creado.desc', limit: 50 }); } catch { notifs = []; }
  const n = notifs.filter(x => !x.leida).length;
  const b = $('#b-not'); if (b) { b.hidden = !n; b.textContent = n > 9 ? '9+' : n; }
  if ('setAppBadge' in navigator) { n ? navigator.setAppBadge(n).catch(() => {}) : navigator.clearAppBadge?.().catch(() => {}); }
  return notifs;
}
let vistos = null;
async function escucharNotificaciones() {
  await cargarNotificaciones();
  vistos = new Set(notifs.map(n => n.id));
  api.escuchar('notificaciones', `user_id=eq.${S.user.id}`, async () => {
    await cargarNotificaciones();
    for (const n of notifs.filter(x => !vistos.has(x.id) && !x.leida)) {
      vistos.add(n.id); toast(n.titulo + ': ' + (n.cuerpo || ''));
      mostrarNotificacionSistema(n);
    }
  });
  if (puede('solicitudes')) api.escuchar('solicitudes', null, contarSolicitudes);
}
async function mostrarNotificacionSistema(n) {
  if (!('Notification' in window) || Notification.permission !== 'granted' || document.visibilityState === 'visible') return;
  const reg = await navigator.serviceWorker?.getRegistration();
  reg?.showNotification(n.titulo, { body: n.cuerpo || '', icon: 'assets/img/icon-192.png', badge: 'assets/img/badge-96.png', data: { url: 'app.html' + (n.enlace || '') } });
}
async function contarSolicitudes() {
  if (!puede('solicitudes')) return;
  try {
    const n = (await api.list('solicitudes', { eq: { estado: 'Nueva' } })).length;
    const b = $('#b-sol'); if (b) { b.hidden = !n; b.textContent = n; }
  } catch { /* */ }
}
export async function marcarLeidas(ids) {
  for (const id of ids) { try { await api.update('notificaciones', id, { leida: true }); } catch { /* */ } }
  await cargarNotificaciones();
}
async function panelNotificaciones() {
  await cargarNotificaciones();
  const p = panel({
    titulo: 'Notificaciones',
    cuerpo: notifs.length ? `<div class="notif-lista">${notifs.map(n => `<a class="notif ${n.leida ? '' : 'nueva'}" href="${esc(n.enlace || '#/notificaciones')}" data-id="${n.id}">
      <span class="notif-ic t-${esc(n.tipo)}">${icon({ cita: 'calendar', sesion: 'activity', alerta: 'alert', aviso: 'megaphone' }[n.tipo] || 'bell')}</span>
      <div><b>${esc(n.titulo)}</b><p>${esc(n.cuerpo || '')}</p><small class="muted">${hace(n.creado)}</small></div></a>`).join('')}</div>`
      : `<div class="vacio">${icon('bell', 'xl')}<p>No tiene notificaciones.</p></div>`,
    pie: `${'Notification' in window && Notification.permission !== 'granted' ? `<button class="btn soft" data-permiso>${icon('bell', 'sm')} Activar avisos en este dispositivo</button>` : ''}
      <button class="btn ghost" data-leer>${icon('check', 'sm')} Marcar todo como leído</button>`,
  });
  $$('.notif', p.el).forEach(a => a.addEventListener('click', () => { marcarLeidas([Number(a.dataset.id)]); p.cerrar(); }));
  $('[data-leer]', p.el).onclick = async () => { await marcarLeidas(notifs.filter(n => !n.leida).map(n => n.id)); p.cerrar(); toast('Listo', 'ok'); };
  const bp = $('[data-permiso]', p.el); if (bp) bp.onclick = async () => { await activarPush(); p.cerrar(); };
}
export async function activarPush() {
  if (!('Notification' in window)) { toast('Este navegador no permite notificaciones. En iPhone: agregue la app a la pantalla de inicio primero.', 'error'); return false; }
  const r = await Notification.requestPermission();
  if (r !== 'granted') { toast('No se dio permiso para notificaciones', 'error'); return false; }
  try {
    const reg = await navigator.serviceWorker.ready;
    if (CONFIG.vapidPublicKey && 'PushManager' in window) {
      const k = CONFIG.vapidPublicKey.replace(/-/g, '+').replace(/_/g, '/'); const pad = '='.repeat((4 - k.length % 4) % 4);
      const key = Uint8Array.from(atob(k + pad), c => c.charCodeAt(0));
      const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key });
      await api.guardarPush(sub);
    }
    reg.showNotification('Fisiomet', { body: 'Las notificaciones están activadas en este dispositivo.', icon: 'assets/img/icon-192.png' });
  } catch (e) { console.warn(e); }
  toast('Notificaciones activadas', 'ok');
  return true;
}
export { cargarNotificaciones };

// ------------------------------------------------------------------ PWA
let promptInstalar = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); promptInstalar = e; document.body.classList.add('instalable'); });
export async function instalarApp() {
  if (promptInstalar) { promptInstalar.prompt(); await promptInstalar.userChoice; promptInstalar = null; return; }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
  panel({ titulo: 'Instalar la app', centro: true, cuerpo: ios
    ? `<ol class="pasos"><li>Abra esta página en <b>Safari</b>.</li><li>Toque el botón <b>Compartir</b> (cuadro con flecha).</li><li>Elija <b>"Agregar a pantalla de inicio"</b>.</li></ol>`
    : `<ol class="pasos"><li>Abra el menú del navegador (⋮).</li><li>Elija <b>"Instalar aplicación"</b> o <b>"Agregar a pantalla principal"</b>.</li></ol>` });
}
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

// ------------------------------------------------------------------ arranque
(async () => {
  try {
    const s = await api.sesion();
    if (s) await entrar(s); else pantallaLogin();
  } catch (e) { pantallaLogin(e.message); }
})();
