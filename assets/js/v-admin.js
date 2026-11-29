// Tablero, solicitudes, avisos, usuarios y permisos, configuración, bitácora y cuenta
import { api, MODULOS, MODULOS_ROL, ROLES, modulosDe, MODO_DEMO } from './db.js';
import { icon } from './icons.js';
import * as D from './defs.js';
import { S, cargarCatalogos, puede, opciones, nombrePac, log, ir, invalidar } from './ctx.js';
import { esc, $, $$, bs, bs0, fecha, fechaLarga, hora, hoy, sumarDias, hace, toast, errorToast, panel, confirmar, abrirForm, formHTML, leerForm, tabla, vacio,
  avatar, estadoChip, barras, mesNombre, wa, alternarTema } from './ui.js';
import { formPaciente, formCita } from './v-clinica.js';
import { activarPush, instalarApp, marcarLeidas, cargarNotificaciones } from './app.js';

const seguro = p => p.catch(() => []);
const suma = (a, k) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);
const appUrl = () => location.origin + location.pathname.replace(/[^/]*$/, '') + 'app.html';

// ===================================================================== TABLERO
export async function tablero(el) {
  await cargarCatalogos(true);
  const h = hoy(), mes = h.slice(0, 7);
  const ini6 = (() => { const d = new Date(h + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - 5); return d.toISOString().slice(0, 10); })();
  const [citas, pagos, egresos, cargos, pagosTodos, sol, cierres, sesMes] = await Promise.all([
    puede('agenda') ? seguro(api.list('citas', { gte: { fecha: h }, lte: { fecha: sumarDias(h, 6) }, order: 'fecha,hora' })) : [],
    puede('caja') ? seguro(api.list('pagos', { gte: { fecha: ini6 } })) : [], puede('egresos') ? seguro(api.list('egresos', { gte: { fecha: ini6 } })) : [],
    puede('cuentas') ? seguro(api.list('cargos')) : [], puede('cuentas') ? seguro(api.list('pagos')) : [],
    puede('solicitudes') ? seguro(api.list('solicitudes', { eq: { estado: 'Nueva' }, order: 'creado.desc' })) : [],
    seguro(api.list('cierres', { gte: { fecha: sumarDias(h, -30) }, order: 'fecha' })),
    puede('clinico') ? seguro(api.list('sesiones', { gte: { fecha: mes + '-01' } })) : [],
  ]);
  const hoyC = citas.filter(c => c.fecha === h && c.estado !== 'Cancelada');
  const porCobrar = suma(cargos, 'total') - suma(pagosTodos.filter(p => p.paciente_id), 'monto');
  const meses = Array.from({ length: 6 }, (_, i) => { const d = new Date(ini6 + 'T12:00:00'); d.setMonth(d.getMonth() + i); return d.toISOString().slice(0, 7); });
  const ingMes = suma(pagos.filter(p => p.fecha.startsWith(mes)), 'monto'), egMes = suma(egresos.filter(p => p.fecha.startsWith(mes)), 'monto');
  const prox = cierres.filter(c => (c.hasta || c.fecha) >= h).slice(0, 3);
  const saludo = new Date().getHours() < 12 ? 'Buenos días' : new Date().getHours() < 19 ? 'Buenas tardes' : 'Buenas noches';
  const pendientes = hoyC.filter(c => ['Programada', 'Confirmada'].includes(c.estado));
  el.innerHTML = `<section class="hola card"><div><h2>${saludo}, ${esc(S.perfil.nombre.split(' ')[0])}</h2><p>${esc(fechaLarga(h))} · ${hoyC.length ? `${hoyC.length} citas hoy, ${pendientes.length} por atender` : 'Sin citas para hoy'}</p></div>
    <div class="acciones">${puede('pacientes') ? `<button class="btn soft" data-q="pac">${icon('userPlus', 'sm')} Paciente</button>` : ''}${puede('agenda') ? `<button class="btn soft" data-q="cita">${icon('calendar', 'sm')} Cita</button>` : ''}
      ${puede('caja') ? `<button class="btn accent" data-q="pago">${icon('cash', 'sm')} Cobrar</button>` : ''}</div></section>
  ${prox.length ? prox.map(c => `<div class="alerta warn">${icon('ban', 'sm')} <b>${esc(fechaLarga(c.fecha))}${c.hasta ? ' al ' + esc(fechaLarga(c.hasta)) : ''}:</b> ${esc(c.motivo || 'Sin atención')}</div>`).join('') : ''}
  <div class="kpis">
    ${puede('agenda') ? `<a class="kpi" href="#/agenda"><small>${icon('calendar', 'sm')} Citas hoy</small><b>${hoyC.length}</b><span>${citas.length} en los próximos 7 días</span></a>` : ''}
    ${puede('caja') ? `<a class="kpi good" href="#/caja"><small>${icon('cash', 'sm')} Ingresos del mes</small><b>${bs0(ingMes)}</b><span>hoy ${bs0(suma(pagos.filter(p => p.fecha === h), 'monto'))}</span></a>` : ''}
    ${puede('egresos') ? `<a class="kpi" href="#/gastos"><small>${icon('trend', 'sm')} Utilidad del mes</small><b>${bs0(ingMes - egMes)}</b><span>gastos ${bs0(egMes)}</span></a>` : ''}
    ${puede('cuentas') ? `<a class="kpi bad" href="#/cuentas"><small>${icon('wallet', 'sm')} Por cobrar</small><b>${bs0(porCobrar)}</b></a>` : ''}
    ${puede('clinico') ? `<div class="kpi"><small>${icon('activity', 'sm')} Sesiones del mes</small><b>${sesMes.length}</b></div>` : ''}
    ${puede('pacientes') ? `<a class="kpi" href="#/pacientes"><small>${icon('users', 'sm')} Pacientes</small><b>${S.cat.pacientes.length}</b><span>${S.cat.pacientes.filter(p => (p.creado || '').startsWith(mes)).length} nuevos este mes</span></a>` : ''}
    ${puede('solicitudes') ? `<a class="kpi ${sol.length ? 'warn' : ''}" href="#/solicitudes"><small>${icon('inbox', 'sm')} Solicitudes nuevas</small><b>${sol.length}</b></a>` : ''}
  </div>
  <div class="grid2">
    ${puede('agenda') ? `<div class="card pad"><div class="sec-head"><h3>${icon('calendar', 'sm')} Citas de hoy</h3><a href="#/agenda" class="small">Ver agenda</a></div>
      ${hoyC.length ? hoyC.map(c => `<div class="linea"><b class="cita-hora">${hora(c.hora)}</b> ${c.paciente_id ? `<a href="#/paciente/${c.paciente_id}">${esc(c.paciente_nombre)}</a>` : esc(c.paciente_nombre || '')} ${estadoChip(c.estado)}
        <small class="block muted">${esc(c.motivo || '')} · ${esc(S.cat.P[c.profesional_id]?.nombre || '')}${c.lugar !== 'Consultorio' ? ' · ' + esc(c.lugar || '') : ''}</small></div>`).join('') : '<p class="muted">No hay citas para hoy.</p>'}</div>` : ''}
    ${puede('caja') && puede('egresos') ? `<div class="card pad"><h3>${icon('chart', 'sm')} Ingresos y gastos (6 meses)</h3>${barras(meses.map(m => ({ label: mesNombre(m), valores: [suma(pagos.filter(p => p.fecha.startsWith(m)), 'monto'), suma(egresos.filter(p => p.fecha.startsWith(m)), 'monto')] })),
      { series: [{ nombre: 'Ingresos', color: '#1d8893' }, { nombre: 'Gastos', color: '#43427c' }] })}</div>`
      : puede('caja') ? `<div class="card pad"><h3>${icon('chart', 'sm')} Ingresos (6 meses)</h3>${barras(meses.map(m => ({ label: mesNombre(m), valores: [suma(pagos.filter(p => p.fecha.startsWith(m)), 'monto')] })), { series: [{ nombre: 'Ingresos', color: '#1d8893' }] })}</div>` : ''}
    ${sol.length ? `<div class="card pad"><div class="sec-head"><h3>${icon('inbox', 'sm')} Solicitudes nuevas</h3><a href="#/solicitudes" class="small">Ver todas</a></div>
      ${sol.slice(0, 4).map(s => `<div class="linea"><b>${esc(s.nombre)}</b> <span class="chip ${s.tipo === 'derivacion' ? 'brand' : 'warn'}">${s.tipo === 'derivacion' ? 'Derivación' : s.tipo === 'cita_paciente' ? 'Paciente' : 'Web'}</span><small class="block muted">${esc(s.motivo || '')} · ${hace(s.creado)}</small></div>`).join('')}</div>` : ''}
  </div>`;
  el.onclick = e => {
    const b = e.target.closest('[data-q]'); if (!b) return;
    if (b.dataset.q === 'pac') formPaciente();
    if (b.dataset.q === 'cita') formCita({}, () => tablero(el));
    if (b.dataset.q === 'pago') import('./v-finanzas.js').then(m => m.formPago({}, () => tablero(el)));
  };
}

// ===================================================================== SOLICITUDES
export async function solicitudes(el, _, params) {
  await cargarCatalogos();
  const est = params.estado || 'Nueva';
  const todas = await api.list('solicitudes', { order: 'creado.desc' });
  const lista = est === 'todas' ? todas : todas.filter(s => s.estado === est);
  const tipoTxt = { cita_web: ['Reserva web', 'warn', 'globe'], derivacion: ['Derivación médica', 'brand', 'stethoscope'], cita_paciente: ['Pedido de paciente', 'accent', 'smartphone'] };
  el.innerHTML = `<div class="page-head"><div><h2>Solicitudes</h2><p class="muted">Reservas desde la página web, derivaciones de médicos y pedidos de pacientes</p></div></div>
    <div class="seg">${['Nueva', 'Contactada', 'Agendada', 'Descartada', 'todas'].map(s => `<a href="#/solicitudes?estado=${s}" class="${s === est ? 'on' : ''}">${s === 'todas' ? 'Todas' : s + 's'} <small>${s === 'todas' ? todas.length : todas.filter(x => x.estado === s).length}</small></a>`).join('')}</div>
    <div class="cards-grid">${lista.map(s => { const [tn, tc, ti] = tipoTxt[s.tipo] || tipoTxt.cita_web; const m = S.cat.M[s.medico_id];
      return `<article class="card pad sol"><div class="trat-h"><span class="chip ${tc}">${icon(ti, 'sm')} ${tn}</span><small class="muted">${hace(s.creado)}</small></div>
        <h3>${esc(s.nombre || '')}</h3>
        <p class="small">${s.telefono ? `${icon('phone', 'sm')} ${esc(s.telefono)} ` : ''}${s.email ? ` · ${esc(s.email)}` : ''}${s.pais ? ` · ${icon('globe', 'sm')} ${esc(s.pais)}` : ''}${s.idioma && s.idioma !== 'es' ? ` · ${esc(s.idioma.toUpperCase())}` : ''}</p>
        ${m ? `<p class="small">${icon('stethoscope', 'sm')} Derivado por <b>${esc(m.nombre)}</b>${s.comision_tipo ? ` · ${s.comision_tipo === 'porcentaje' ? s.comision_valor + ' %' : s.comision_tipo === 'fijo_sesion' ? 'Bs ' + s.comision_valor + '/sesión' : 'sin comisión'}` : ''}</p>` : ''}
        <div class="alerta info small">${esc(s.motivo || 'Sin motivo indicado')}</div>
        ${s.preferencia_fecha || s.preferencia_hora ? `<p class="small">${icon('clock', 'sm')} Prefiere: ${esc(fecha(s.preferencia_fecha))} ${esc(s.preferencia_hora || '')} · ${esc(s.lugar || '')}</p>` : ''}
        <div class="acciones">${s.telefono ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${wa(s.telefono, s.idioma === 'en' ? `Hello ${s.nombre}, this is Fisiomet in Sucre. We received your appointment request.` : `Hola ${s.nombre}, le escribimos de Fisiomet. Recibimos su solicitud de cita.`)}">${icon('whatsapp', 'sm')} Escribir</a>` : ''}
          ${s.paciente_id ? `<button class="btn sm" data-agendar="${s.id}">${icon('calendar', 'sm')} Agendar</button>` : `<button class="btn sm" data-registrar="${s.id}">${icon('userPlus', 'sm')} Registrar paciente</button>`}
          ${s.estado === 'Nueva' ? `<button class="btn ghost sm" data-est="Contactada" data-id="${s.id}">Contactada</button>` : ''}
          ${s.estado !== 'Descartada' ? `<button class="btn ghost sm" data-est="Descartada" data-id="${s.id}" title="Descartar">${icon('x', 'sm')}</button>` : ''}</div></article>`; }).join('') || vacio('No hay solicitudes aquí', 'inbox')}</div>`;
  const recargar = () => solicitudes(el, _, params);
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.est) { await api.update('solicitudes', b.dataset.id, { estado: b.dataset.est }); recargar(); }
      if (b.dataset.registrar) {
        const s = todas.find(x => x.id == b.dataset.registrar); const [nom, ...ap] = (s.nombre || '').split(' ');
        const m = S.cat.M[s.medico_id];
        formPaciente(null, { nombres: nom, apellidos: ap.join(' '), telefono: s.telefono, email: s.email, idioma: s.idioma || 'es', nacionalidad: s.pais && !/bolivia/i.test(s.pais) ? s.pais : 'Boliviana',
          tipo_doc: s.pais && !/bolivia/i.test(s.pais) ? 'Pasaporte' : 'CI', medico_id: s.medico_id, referido_por: s.medico_id ? 'Médico derivante' : 'Página web',
          comision_tipo: s.comision_tipo || m?.comision_tipo || 'ninguna', comision_valor: s.comision_valor ?? m?.comision_valor ?? 0, observaciones: s.motivo }, null, s.id);
      }
      if (b.dataset.agendar) {
        const s = todas.find(x => x.id == b.dataset.agendar);
        formCita({ paciente_id: s.paciente_id, fecha: s.preferencia_fecha || hoy(), motivo: s.motivo, origen: s.tipo }, async () => { await api.update('solicitudes', s.id, { estado: 'Agendada' }); recargar(); });
      }
    } catch (err) { errorToast(err); }
  };
}

// ===================================================================== AVISOS y días sin atención
const PLANTILLAS = [
  ['Sin atención', 'Aviso de Fisiomet', 'Le informamos que el [día] no habrá atención en el consultorio. Si tenía cita, le escribiremos para reprogramarla. Gracias por su comprensión.'],
  ['Recordatorio', 'Recordatorio de su tratamiento', 'Le recordamos continuar con sus ejercicios en casa y asistir a sus sesiones. ¡La constancia es clave para su recuperación!'],
  ['Horario especial', 'Horario especial', 'Esta semana atenderemos en horario especial: [horario]. Para reservar escríbanos por WhatsApp.'],
  ['Saludo', 'Fisiomet le saluda', '¡Gracias por confiar en Fisiomet! Estamos para ayudarle a moverse sin dolor.'],
];
export async function avisos(el) {
  await cargarCatalogos();
  const cierres = await seguro(api.list('cierres', { order: 'fecha.desc' }));
  const [perfP, perfM] = await Promise.all([seguro(api.list('perfiles', { eq: { rol: 'paciente', activo: true } })), seguro(api.list('perfiles', { eq: { rol: 'medico', activo: true } }))]);
  el.innerHTML = `<div class="page-head"><div><h2>Avisos y días sin atención</h2><p class="muted">Los avisos llegan solo a la cuenta de cada destinatario (app y notificación en el celular).</p></div></div>
  <div class="grid2">
    <form class="card pad" id="faviso"><h3>${icon('megaphone', 'sm')} Enviar aviso</h3>
      <div class="chips">${PLANTILLAS.map((p, i) => `<button type="button" class="chip brand" data-pl="${i}">${esc(p[0])}</button>`).join('')}</div>
      <div class="grid-form">
        <label class="field full"><span>Para</span><select name="destino">
          <option value="todos_pacientes">Todos los pacientes con app (${perfP.length})</option><option value="pacientes_fecha">Pacientes con cita en una fecha</option>
          <option value="paciente">Un paciente</option><option value="medicos">Médicos aliados con acceso (${perfM.length})</option><option value="personal">Personal del consultorio</option></select></label>
        <label class="field" data-si="pacientes_fecha" hidden><span>Desde</span><input type="date" name="desde" value="${hoy()}"></label>
        <label class="field" data-si="pacientes_fecha" hidden><span>Hasta</span><input type="date" name="hasta"></label>
        <label class="field full" data-si="paciente" hidden><span>Paciente</span><select name="ref"><option value="">—</option>${S.cat.pacientes.filter(p => perfP.some(u => u.paciente_id === p.id)).map(p => `<option value="${p.id}">${esc(nombrePac(p))}</option>`).join('')}</select>
          <small class="help">Solo aparecen pacientes que ya tienen acceso a la app.</small></label>
        <label class="field full"><span>Título</span><input name="titulo" required maxlength="80"></label>
        <label class="field full"><span>Mensaje</span><textarea name="cuerpo" required maxlength="500" rows="4"></textarea></label>
      </div>
      <div class="acciones"><button class="btn">${icon('send', 'sm')} Enviar aviso</button></div>
      <p class="small muted">Para pacientes sin app use WhatsApp desde su ficha o la agenda.</p></form>
    <div class="card pad"><div class="sec-head"><h3>${icon('ban', 'sm')} Días sin atención</h3><button class="btn sm" data-cierre>${icon('plus', 'sm')} Agregar</button></div>
      ${cierres.length ? cierres.map(c => `<div class="linea"><b>${esc(fechaLarga(c.fecha))}${c.hasta ? ' → ' + esc(fechaLarga(c.hasta)) : ''}</b> ${c.publico ? '<span class="chip accent">Visible en la web</span>' : ''}
        <small class="block muted">${esc(c.motivo || '')}</small><button class="btn ghost sm" data-borrar="${c.id}">${icon('trash', 'sm')}</button></div>`).join('') : '<p class="muted">No hay días bloqueados.</p>'}</div>
  </div>`;
  const f = $('#faviso', el);
  const vis = () => $$('[data-si]', f).forEach(x => x.hidden = x.dataset.si !== f.destino.value);
  f.destino.onchange = vis;
  $$('[data-pl]', f).forEach(b => b.onclick = () => { const p = PLANTILLAS[b.dataset.pl]; f.titulo.value = p[1]; f.cuerpo.value = p[2]; f.cuerpo.focus(); });
  f.onsubmit = async e => {
    e.preventDefault();
    if (/\[[^\]]+\]/.test(f.cuerpo.value) && !(await confirmar('El mensaje todavía tiene partes entre [corchetes] para completar. ¿Enviar igual?'))) return;
    if (f.destino.value === 'paciente' && !f.ref.value) { toast('Elija el paciente', 'error'); return; }
    try {
      const n = await api.rpc('notificar', { destino: f.destino.value, titulo: f.titulo.value, cuerpo: f.cuerpo.value, ref: f.ref.value || null, desde: f.desde.value || null, hasta: f.hasta.value || null });
      log(`Envió aviso "${f.titulo.value}" a ${n} usuarios`); toast(`Aviso enviado a ${n} usuario(s)`, 'ok'); f.reset(); vis();
    } catch (err) { errorToast(err); }
  };
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cierre !== undefined) formCierre({}, () => avisos(el));
    if (b.dataset.borrar && await confirmar('¿Quitar este día sin atención?')) { await api.remove('cierres', b.dataset.borrar); avisos(el); }
  };
}
export function formCierre(v = {}, despues) {
  abrirForm({
    titulo: 'Día sin atención', secciones: D.CIERRE, valores: { publico: true, avisar: true, reprogramar: false, ...v },
    async onGuardar(x) {
      const { avisar, reprogramar, ...fila } = x;
      await api.insert('cierres', fila);
      const hasta = x.hasta || x.fecha;
      let msg = 'Día sin atención guardado';
      if (reprogramar && puede('agenda')) {
        const cs = (await api.list('citas', { gte: { fecha: x.fecha }, lte: { fecha: hasta } })).filter(c => ['Programada', 'Confirmada'].includes(c.estado));
        for (const c of cs) await api.update('citas', c.id, { estado: 'Cancelada', notas: ((c.notas || '') + ' · Cancelada por: ' + x.motivo).trim() });
        msg += ` · ${cs.length} citas canceladas (revise la agenda para reprogramar)`;
      }
      if (avisar && puede('notificaciones')) {
        const n = await api.rpc('notificar', { destino: 'todos_pacientes', titulo: 'Aviso: no habrá atención', cuerpo: `${fechaLarga(x.fecha)}${x.hasta ? ' al ' + fechaLarga(x.hasta) : ''}: ${x.motivo}`, ref: null, desde: null, hasta: null });
        msg += ` · aviso enviado a ${n} pacientes`;
      }
      log(`Bloqueó ${x.fecha}${x.hasta ? ' a ' + x.hasta : ''}: ${x.motivo}`); toast(msg, 'ok'); despues?.();
    },
  });
}

// ===================================================================== USUARIOS Y PERMISOS
export async function usuarios(el) {
  await cargarCatalogos(true);
  const lista = await api.list('perfiles', { order: 'rol,nombre' });
  const grupos = Object.keys(ROLES);
  el.innerHTML = `<div class="page-head"><div><h2>Usuarios y permisos</h2><p class="muted">Cada persona entra con su usuario y contraseña y ve solo los módulos que usted le permita.</p></div>
    <div class="acciones"><button class="btn" data-nuevo>${icon('userPlus', 'sm')} Nuevo usuario</button></div></div>
    <div class="roles-info">${['admin', 'secretaria', 'contable', 'fisioterapeuta', 'medico', 'paciente'].map(r => `<div class="card pad"><b>${ROLES[r]}</b>
      <small class="muted">${r === 'medico' ? 'Ve el avance de los pacientes que derivó y sus comisiones. Puede derivar pacientes.' : r === 'paciente' ? 'Ve sus citas, sesiones, ejercicios, avisos y lo que debe.' : MODULOS.filter(m => MODULOS_ROL[r].includes(m.id)).map(m => m.nombre).join(' · ')}</small></div>`).join('')}</div>
    ${tabla([{ t: 'Usuario', f: u => `<div class="persona">${avatar(u.nombre)}<div><b>${esc(u.nombre)}</b><small>${esc(u.usuario)}</small></div></div>` },
      { t: 'Rol', f: u => `<span class="chip ${u.rol === 'admin' ? 'brand' : u.rol === 'paciente' ? 'accent' : ''}">${esc(ROLES[u.rol])}</span>${u.modulos ? ' <span class="chip warn">Permisos personalizados</span>' : ''}` },
      { t: 'Vinculado a', f: u => esc(u.paciente_id ? nombrePac(S.cat.PA[u.paciente_id]) : u.medico_id ? S.cat.M[u.medico_id]?.nombre : u.profesional_id ? S.cat.P[u.profesional_id]?.nombre : '') },
      { t: 'Estado', f: u => u.activo ? '<span class="chip good">Activo</span>' : '<span class="chip bad">Desactivado</span>' },
      { t: '', f: u => `<button class="btn ghost sm" data-ed="${u.id}">${icon('edit', 'sm')} Editar</button>` }],
    lista.sort((a, b) => grupos.indexOf(a.rol) - grupos.indexOf(b.rol)), { vacioTxt: 'Sin usuarios' })}`;
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.nuevo !== undefined) formUsuario(null, () => usuarios(el));
    if (b.dataset.ed) formUsuario(lista.find(u => u.id === b.dataset.ed), () => usuarios(el));
  };
}
const claveAleatoria = () => String(Math.floor(100000 + Math.random() * 900000));
export function formUsuario(u = null, despues, previo = {}) {
  const v = u ? { ...u } : { rol: 'secretaria', activo: true, ...previo };
  const op = opciones();
  const p = panel({
    titulo: u ? 'Editar usuario' : 'Nuevo usuario', ancho: true,
    cuerpo: `<form id="fusr" autocomplete="off"><div class="grid-form">
      <label class="field"><span>Nombre completo <b class="req">*</b></span><input name="nombre" required value="${esc(v.nombre || '')}"></label>
      <label class="field"><span>Usuario para ingresar <b class="req">*</b></span><input name="usuario" required autocapitalize="none" value="${esc(v.usuario || '')}" placeholder="ej. maria o correo@gmail.com"></label>
      <label class="field"><span>Rol <b class="req">*</b></span><select name="rol">${Object.entries(ROLES).map(([k, n]) => `<option value="${k}" ${k === v.rol ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="field"><span>${u ? 'Nueva contraseña (vacío = no cambiar)' : 'Contraseña'} ${u ? '' : '<b class="req">*</b>'}</span><div class="pass"><input name="clave" value="${u ? '' : claveAleatoria()}" autocomplete="new-password"><button type="button" class="btn icon ghost" data-gen title="Generar">${icon('refresh', 'sm')}</button></div></label>
      <label class="field" data-v="profesional"><span>Vincular a profesional (fisioterapeuta)</span><select name="profesional_id"><option value="">—</option>${op.profesionales.map(([i, n]) => `<option value="${i}" ${i == v.profesional_id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="field" data-v="medico"><span>Médico aliado <b class="req">*</b></span><select name="medico_id"><option value="">—</option>${op.medicos.map(([i, n]) => `<option value="${i}" ${i == v.medico_id ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select></label>
      <label class="field full" data-v="paciente"><span>Paciente <b class="req">*</b></span><select name="paciente_id"><option value="">—</option>${S.cat.pacientes.map(x => `<option value="${x.id}" ${x.id == v.paciente_id ? 'selected' : ''}>${esc(x.codigo + ' · ' + nombrePac(x))}</option>`).join('')}</select></label>
      <label class="field check-line"><input type="checkbox" name="activo" ${v.activo !== false ? 'checked' : ''}> <span>Usuario activo (puede ingresar)</span></label>
    </div>
    <fieldset class="fs" data-v="modulos"><legend>Permisos: ¿a qué puede entrar?</legend>
      <label class="check-line"><input type="checkbox" name="por_defecto" ${!v.modulos ? 'checked' : ''}> <span>Usar los permisos normales del rol</span></label>
      <div class="mod-grid">${MODULOS.map(m => `<label class="mod"><input type="checkbox" name="mod" value="${m.id}"><span>${icon(m.icon, 'sm')}<b>${esc(m.nombre)}</b><small>${esc(m.desc)}</small></span></label>`).join('')}</div>
    </fieldset></form>`,
    pie: `${u && u.id !== S.user.id ? `<button class="btn danger" data-del>${icon('trash', 'sm')} Eliminar</button>` : ''}<span class="flex1"></span><button class="btn ghost" data-cerrar>Cancelar</button><button class="btn" form="fusr">${icon('check', 'sm')} Guardar</button>`,
  });
  const f = $('#fusr', p.el);
  const mods = () => $$('[name=mod]', f);
  const pintarMods = () => {
    const rol = f.rol.value; const def = f.por_defecto.checked;
    const actuales = def ? MODULOS_ROL[rol] : (v.modulos && v.rol === rol ? v.modulos : MODULOS_ROL[rol]);
    mods().forEach(c => { c.checked = rol === 'admin' || actuales.includes(c.value); c.disabled = def || rol === 'admin'; });
    $$('[data-v]', f).forEach(x => { const k = x.dataset.v; x.hidden = k === 'modulos' ? ['medico', 'paciente'].includes(rol) : k === 'profesional' ? ['medico', 'paciente'].includes(rol) : k !== rol; });
  };
  f.rol.onchange = () => { f.por_defecto.checked = true; pintarMods(); };
  f.por_defecto.onchange = pintarMods; pintarMods();
  $('[data-gen]', f).onclick = () => { f.clave.value = claveAleatoria(); };
  const del = $('[data-del]', p.el);
  if (del) del.onclick = async () => { if (await confirmar(`¿Eliminar el usuario ${u.usuario}? Ya no podrá ingresar.`, { peligro: true, ok: 'Eliminar' })) { try { await api.usuarioAdmin({ accion: 'eliminar', id: u.id }); log(`Eliminó usuario ${u.usuario}`); p.cerrar(); despues?.(); } catch (e) { errorToast(e); } } };
  f.onsubmit = async e => {
    e.preventDefault();
    const rol = f.rol.value;
    const b = { accion: u ? 'editar' : 'crear', id: u?.id, nombre: f.nombre.value.trim(), usuario: f.usuario.value.trim().toLowerCase(), rol, clave: f.clave.value || undefined,
      activo: f.activo.checked, profesional_id: Number(f.profesional_id.value) || null, medico_id: rol === 'medico' ? Number(f.medico_id.value) || null : null,
      paciente_id: rol === 'paciente' ? Number(f.paciente_id.value) || null : null,
      modulos: f.por_defecto.checked || ['admin', 'medico', 'paciente'].includes(rol) ? null : mods().filter(c => c.checked).map(c => c.value) };
    if (!b.nombre || !b.usuario) return toast('Complete nombre y usuario', 'error');
    if (!u && (!b.clave || b.clave.length < 6)) return toast('La contraseña debe tener al menos 6 caracteres', 'error');
    if (b.clave && b.clave.length < 6) return toast('La contraseña debe tener al menos 6 caracteres', 'error');
    if (rol === 'medico' && !b.medico_id) return toast('Elija el médico aliado', 'error');
    if (rol === 'paciente' && !b.paciente_id) return toast('Elija el paciente', 'error');
    if (u && u.id === S.user.id && rol !== 'admin' && S.perfil.rol === 'admin' && !(await confirmar('Está quitándose el rol de administrador a sí mismo. ¿Continuar?'))) return;
    try {
      await api.usuarioAdmin(b); log(`${u ? 'Editó' : 'Creó'} usuario ${b.usuario} (${rol})`);
      p.cerrar(); despues?.();
      if (b.clave) mostrarCredenciales(b, rol === 'paciente' ? S.cat.PA[b.paciente_id] : rol === 'medico' ? S.cat.M[b.medico_id] : null);
      else toast('Usuario guardado', 'ok');
    } catch (err) { errorToast(err); }
  };
}
function mostrarCredenciales(b, persona) {
  const tel = persona?.telefono;
  const txt = `Hola ${b.nombre.split(' ')[0]}, este es su acceso a la app de Fisiomet:\n${appUrl()}\nUsuario: ${b.usuario}\nContraseña: ${b.clave}\n${b.rol === 'paciente' ? 'Ahí verá sus citas, su avance, sus ejercicios y su estado de cuenta.' : b.rol === 'medico' ? 'Ahí verá el avance de los pacientes que nos deriva.' : ''} Le recomendamos cambiar la contraseña al ingresar.`;
  const p = panel({ titulo: 'Acceso creado', centro: true, cuerpo: `<div class="exito">${icon('key', 'xl')}<p>Comparta estos datos con <b>${esc(b.nombre)}</b>:</p>
    <div class="credencial"><div><small>Dirección</small><b>${esc(appUrl())}</b></div><div><small>Usuario</small><b>${esc(b.usuario)}</b></div><div><small>Contraseña</small><b>${esc(b.clave)}</b></div></div></div>`,
    pie: `<button class="btn ghost" data-copiar>${icon('copy', 'sm')} Copiar</button>${tel ? `<a class="btn wa" target="_blank" rel="noopener" href="${wa(tel, txt)}">${icon('whatsapp', 'sm')} Enviar por WhatsApp</a>` : ''}` });
  $('[data-copiar]', p.el).onclick = () => navigator.clipboard?.writeText(txt).then(() => toast('Copiado', 'ok'));
}
export function formAccesoPaciente(pac, perfil, despues) {
  if (perfil) return formUsuario(perfil, despues);
  const base = (pac.ci || (pac.nombres.split(' ')[0] + pac.apellidos.split(' ')[0])).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9.]/g, '');
  formUsuario(null, despues, { rol: 'paciente', paciente_id: pac.id, nombre: nombrePac(pac), usuario: base });
}
export function formAccesoMedico(m, perfil, despues) {
  if (perfil) return formUsuario(perfil, despues);
  const base = m.nombre.toLowerCase().replace(/^(dr|dra)\.?\s+/, '').normalize('NFD').replace(/[̀-ͯ]/g, '').split(' ').slice(0, 2).join('.').replace(/[^a-z.]/g, '');
  formUsuario(null, despues, { rol: 'medico', medico_id: m.id, nombre: m.nombre, usuario: base });
}

// ===================================================================== CONFIGURACIÓN
export async function config(el, _, params) {
  await cargarCatalogos(true);
  const tab = params.tab || 'consultorio';
  const tabs = [['consultorio', 'Consultorio', 'home'], ['servicios', 'Servicios y precios', 'receipt'], ['profesionales', 'Profesionales', 'users'], ['sistema', 'Sistema y respaldo', 'settings']];
  el.innerHTML = `<div class="page-head"><div><h2>Configuración</h2></div></div>
    <div class="tabs">${tabs.map(([k, n, ic]) => `<a href="#/config?tab=${k}" class="${k === tab ? 'on' : ''}">${icon(ic, 'sm')} ${n}</a>`).join('')}</div><div id="cfg"></div>`;
  const c = $('#cfg', el);
  if (tab === 'consultorio') {
    c.innerHTML = `<form class="card pad" id="fcl">${formHTML(D.CLINICA, S.clinica)}<div class="acciones"><button class="btn">${icon('check', 'sm')} Guardar</button></div></form>`;
    $('#fcl', c).onsubmit = async e => { e.preventDefault(); const { v, errores } = leerForm(e.target, D.CLINICA); if (errores.length) return toast(errores[0], 'error');
      try { await api.upsertConfig('clinica', { ...S.clinica, ...v }); log('Editó datos del consultorio'); invalidar(); toast('Datos guardados. Se ven en la página web.', 'ok'); } catch (err) { errorToast(err); } };
  }
  if (tab === 'servicios') {
    c.innerHTML = `<div class="acciones"><button class="btn" data-nuevo>${icon('plus', 'sm')} Nuevo servicio</button></div>${tabla([{ t: 'Servicio', f: s => `<b>${esc(s.nombre)}</b><small class="block muted">${esc(s.descripcion || '')}</small>` },
      { t: 'Precio', cls: 'num r', f: s => s.precio ? bs(s.precio) : '<span class="muted">A consultar</span>' }, { t: 'Duración', f: s => (s.duracion_min || '') + ' min' },
      { t: 'Web', f: s => s.publico ? '<span class="chip accent">Visible</span>' : '' }, { t: 'Estado', f: s => s.activo ? '<span class="chip good">Activo</span>' : '<span class="chip">Inactivo</span>' },
      { t: '', f: s => `<button class="btn ghost sm" data-ed="${s.id}">${icon('edit', 'sm')}</button>` }], S.cat.servicios)}`;
    c.onclick = e => { const b = e.target.closest('button'); if (!b) return; const s = S.cat.SV[b.dataset.ed];
      abrirForm({ titulo: s ? 'Editar servicio' : 'Nuevo servicio', secciones: D.SERVICIO, valores: s || { activo: true, publico: true, duracion_min: 60 },
        async onGuardar(x) { s ? await api.update('servicios', s.id, x) : await api.insert('servicios', x); log(`Guardó servicio ${x.nombre}`); config(el, _, params); } }); };
  }
  if (tab === 'profesionales') {
    c.innerHTML = `<div class="acciones"><button class="btn" data-nuevo>${icon('plus', 'sm')} Nuevo profesional</button></div><div class="cards-grid">${S.cat.profesionales.map(p => `<div class="card pad">
      <div class="persona">${avatar(p.nombre, p.color)}<div><b>${esc(p.nombre)}</b><small>${esc(p.profesion || '')}</small></div></div><p class="small muted">${esc(p.especialidades || '')}</p>
      <div class="acciones">${p.activo ? '<span class="chip good">Activo</span>' : '<span class="chip">Inactivo</span>'}<button class="btn ghost sm" data-ed="${p.id}">${icon('edit', 'sm')} Editar</button></div></div>`).join('')}</div>`;
    c.onclick = e => { const b = e.target.closest('button'); if (!b) return; const p = S.cat.P[b.dataset.ed];
      abrirForm({ titulo: p ? 'Editar profesional' : 'Nuevo profesional', secciones: D.PROFESIONAL, valores: p || { activo: true, color: '#23939e' },
        async onGuardar(x) { p ? await api.update('profesionales', p.id, x) : await api.insert('profesionales', x); log(`Guardó profesional ${x.nombre}`); config(el, _, params); } }); };
  }
  if (tab === 'sistema') {
    c.innerHTML = `<div class="grid2"><div class="card pad"><h3>${icon('download', 'sm')} Respaldo completo</h3><p>Descarga todos los datos (pacientes, fichas, sesiones, caja…) en un archivo. Guárdelo en un USB o en la nube cada semana.</p>
      <button class="btn" data-backup>${icon('download', 'sm')} Descargar respaldo</button></div>
      <div class="card pad"><h3>${icon('info', 'sm')} Estado</h3><p>Modo: <b>${MODO_DEMO ? 'Demostración (datos solo en este navegador)' : 'Supabase (en la nube)'}</b></p>
      ${MODO_DEMO ? `<p class="small muted">Para usarlo de verdad, configure Supabase en <code>assets/js/config.js</code> (vea LEEME).</p><button class="btn danger" data-reset>${icon('refresh', 'sm')} Reiniciar datos de demostración</button>` : ''}</div></div>`;
    c.onclick = async e => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.reset !== undefined && await confirmar('¿Borrar los cambios y volver a los datos de ejemplo?', { peligro: true })) { api.reiniciar(); location.reload(); }
      if (b.dataset.backup !== undefined) {
        b.disabled = true; const out = { fecha: new Date().toISOString(), version: 1 };
        for (const t of ['config', 'profesionales', 'servicios', 'medicos', 'pacientes', 'fichas', 'sesiones', 'citas', 'cargos', 'pagos', 'egresos', 'liquidaciones', 'archivos', 'solicitudes', 'cierres', 'perfiles', 'bitacora'])
          out[t] = await seguro(api.list(t));
        const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: 'application/json' }));
        a.download = `fisiomet_respaldo_${hoy()}.json`; a.click(); b.disabled = false; log('Descargó respaldo completo');
      }
    };
  }
}

// ===================================================================== BITÁCORA
export async function bitacora(el) {
  const l = await api.list('bitacora', { order: 'fecha.desc', limit: 300 });
  el.innerHTML = `<div class="page-head"><div><h2>Bitácora</h2><p class="muted">Últimas 300 acciones registradas</p></div></div>
    ${tabla([{ t: 'Fecha', f: x => `${fecha(x.fecha)} ${new Date(x.fecha).toTimeString().slice(0, 5)}`, cls: 'nowrap' }, { t: 'Usuario', f: x => esc(x.usuario) }, { t: 'Acción', f: x => esc(x.accion) }], l)}`;
}

// ===================================================================== MI CUENTA / NOTIFICACIONES
export async function perfil(el) {
  const p = S.perfil;
  const permiso = 'Notification' in window ? Notification.permission : 'no';
  el.innerHTML = `<div class="page-head"><div><h2>Mi cuenta</h2></div></div>
  <div class="grid2">
    <div class="card pad"><div class="persona grande">${avatar(p.nombre)}<div><b>${esc(p.nombre)}</b><small>${esc(ROLES[p.rol])} · usuario: ${esc(p.usuario)}</small></div></div>
      ${!['medico', 'paciente'].includes(p.rol) ? `<p class="small muted">Puede entrar a: ${modulosDe(p).map(m => MODULOS.find(x => x.id === m)?.nombre).filter(Boolean).join(', ')}</p>` : ''}</div>
    <form class="card pad" id="fclave"><h3>${icon('lock', 'sm')} Cambiar contraseña</h3>
      <label class="field"><span>Contraseña actual</span><input type="password" name="actual" required autocomplete="current-password"></label>
      <label class="field"><span>Nueva contraseña (mínimo 6)</span><input type="password" name="nueva" required minlength="6" autocomplete="new-password"></label>
      <label class="field"><span>Repetir nueva</span><input type="password" name="rep" required autocomplete="new-password"></label>
      <button class="btn">${icon('check', 'sm')} Cambiar</button></form>
    <div class="card pad"><h3>${icon('smartphone', 'sm')} App en su celular</h3><p>Instale Fisiomet como aplicación y reciba avisos.</p>
      <div class="acciones"><button class="btn" data-instalar>${icon('install', 'sm')} Instalar app</button>
      <button class="btn soft" data-push ${permiso === 'granted' ? 'disabled' : ''}>${icon('bell', 'sm')} ${permiso === 'granted' ? 'Avisos activados' : 'Activar avisos'}</button>
      <button class="btn ghost" data-tema>${icon('moon', 'sm')} Tema claro / oscuro</button></div></div>
  </div>`;
  $('#fclave', el).onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    if (f.nueva.value !== f.rep.value) return toast('Las contraseñas nuevas no coinciden', 'error');
    try { await api.cambiarClave(f.actual.value, f.nueva.value); toast('Contraseña cambiada', 'ok'); f.reset(); } catch (err) { errorToast(err); }
  };
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.instalar !== undefined) instalarApp();
    if (b.dataset.push !== undefined && await activarPush()) perfil(el);
    if (b.dataset.tema !== undefined) alternarTema();
  };
}
export async function misNotificaciones(el) {
  const l = await cargarNotificaciones() || [];
  el.innerHTML = `<div class="page-head"><div><h2>Notificaciones</h2></div><div class="acciones"><button class="btn ghost sm" data-leer>${icon('check', 'sm')} Marcar todo como leído</button></div></div>
    ${l.length ? `<div class="notif-lista card">${l.map(n => `<div class="notif ${n.leida ? '' : 'nueva'}"><span class="notif-ic t-${esc(n.tipo)}">${icon({ cita: 'calendar', sesion: 'activity', alerta: 'alert', aviso: 'megaphone' }[n.tipo] || 'bell')}</span>
      <div><b>${esc(n.titulo)}</b><p>${esc(n.cuerpo || '')}</p><small class="muted">${hace(n.creado)}</small></div></div>`).join('')}</div>` : vacio('No tiene notificaciones', 'bell')}`;
  el.onclick = async e => { if (e.target.closest('[data-leer]')) { await marcarLeidas(l.filter(n => !n.leida).map(n => n.id)); misNotificaciones(el); } };
}
