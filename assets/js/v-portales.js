// Portales: app del paciente y portal del médico derivante
import { api } from './db.js';
import { icon } from './icons.js';
import { S } from './ctx.js';
import { esc, $, $$, bs, fecha, fechaLarga, hora, hoy, toast, errorToast, panel, vacio, avatar, estadoChip, lineaEVA, progreso, wa } from './ui.js';

const T = {
  es: { hola: 'Hola', prox: 'Su próxima cita', sinCita: 'No tiene citas programadas', pedir: 'Pedir una cita', llegar: 'Cómo llegar', escribir: 'Escribir por WhatsApp',
    progreso: 'Su avance', sesiones: 'sesiones', de: 'de', dolor: 'Dolor actual', mejora: 'mejoró', ejercicios: 'Sus ejercicios e indicaciones', sinEj: 'Su fisioterapeuta le dejará aquí sus ejercicios.',
    citas: 'Sus citas', cuenta: 'Su estado de cuenta', total: 'Servicios', pagado: 'Pagado', debe: 'Saldo pendiente', alDia: 'Está al día. ¡Gracias!', pagos: 'Pagos realizados',
    cierre: 'Aviso: no habrá atención', calendario: 'Agregar a mi calendario', motivo: '¿Qué molestia tiene o para qué es la cita?', fechaPref: 'Fecha preferida', horaPref: 'Horario preferido',
    manana: 'Mañana', tarde: 'Tarde', enviar: 'Enviar pedido', enviado: 'Pedido enviado. El consultorio le confirmará la cita.', trat: 'Su tratamiento', obj: 'Objetivo', frec: 'Frecuencia', lugar: 'Lugar' },
  en: { hola: 'Hello', prox: 'Your next appointment', sinCita: 'You have no upcoming appointments', pedir: 'Request an appointment', llegar: 'Directions', escribir: 'Message us on WhatsApp',
    progreso: 'Your progress', sesiones: 'sessions', de: 'of', dolor: 'Current pain', mejora: 'improved', ejercicios: 'Your exercises & instructions', sinEj: 'Your physiotherapist will post your exercises here.',
    citas: 'Your appointments', cuenta: 'Your account', total: 'Services', pagado: 'Paid', debe: 'Balance due', alDia: 'You are all paid up. Thank you!', pagos: 'Payments',
    cierre: 'Notice: clinic closed', calendario: 'Add to my calendar', motivo: 'What is bothering you / reason for the visit?', fechaPref: 'Preferred date', horaPref: 'Preferred time',
    manana: 'Morning', tarde: 'Afternoon', enviar: 'Send request', enviado: 'Request sent. The clinic will confirm your appointment.', trat: 'Your treatment', obj: 'Goal', frec: 'Frequency', lugar: 'Place' },
};

function ics(c, clinica) {
  const d = c.fecha.replace(/-/g, ''), h = hora(c.hora).replace(':', '');
  const fin = String(Number(h.slice(0, 2)) + 1).padStart(2, '0') + h.slice(2);
  const txt = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fisiomet//ES', 'BEGIN:VEVENT', `UID:fisiomet-${c.id}@fisiomet`, `DTSTART;TZID=America/La_Paz:${d}T${h}00`,
    `DTEND;TZID=America/La_Paz:${d}T${fin}00`, `SUMMARY:Fisiomet - ${c.motivo || 'Fisioterapia'}`, `LOCATION:${clinica.direccion || ''} ${clinica.ciudad || ''}`,
    `DESCRIPTION:${clinica.maps || ''}`, 'BEGIN:VALARM', 'TRIGGER:-PT2H', 'ACTION:DISPLAY', 'DESCRIPTION:Cita Fisiomet', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/calendar' })); a.download = 'cita-fisiomet.ics'; a.click();
}

// ===================================================================== PACIENTE
export async function portalPaciente(el) {
  const d = await api.rpc('portal_paciente');
  const t = T[d.paciente.idioma === 'en' || S.perfil.idioma === 'en' ? 'en' : 'es'];
  const c = S.clinica || {};
  const prox = d.citas.filter(x => x.fecha >= hoy() && ['Programada', 'Confirmada'].includes(x.estado)).sort((a, b) => (a.fecha + a.hora).localeCompare(b.fecha + b.hora));
  const trat = d.tratamientos.find(x => x.estado !== 'Alta') || d.tratamientos[0];
  const ses = d.sesiones;
  const ultima = ses.at(-1);
  const primerEva = ses.find(s => s.eva_antes != null)?.eva_antes;
  const tc = d.cargos.reduce((s, x) => s + Number(x.total || 0), 0), tp = d.pagos.reduce((s, x) => s + Number(x.monto || 0), 0), saldo = tc - tp;
  const notas = ses.filter(s => s.nota).reverse().slice(0, 4);
  const indicadas = Number(trat?.sesiones_indicadas) || 0;
  const pct = indicadas ? Math.min(100, Math.round(ses.length / indicadas * 100)) : 0;
  el.innerHTML = `<section class="portal-hero"><div><p class="muted">${esc(t.hola)},</p><h2>${esc(d.paciente.nombres)} 👋</h2></div><img src="assets/img/logo-mark.png" alt="" class="ph-logo"></section>
  ${d.cierres.map(z => `<div class="alerta warn">${icon('ban', 'sm')} <b>${esc(t.cierre)}:</b> ${esc(fechaLarga(z.fecha))}${z.hasta ? ' – ' + esc(fechaLarga(z.hasta)) : ''} · ${esc(z.motivo || '')}</div>`).join('')}
  <div class="grid2">
    <section class="card pad cita-grande">${prox[0] ? `<small class="muted">${esc(t.prox)}</small><h3>${esc(fechaLarga(prox[0].fecha))}</h3><p class="cifra">${hora(prox[0].hora)}</p>
      <p>${estadoChip(prox[0].estado)} · ${esc(prox[0].lugar || '')}${prox[0].profesional ? ' · ' + esc(prox[0].profesional) : ''}</p>
      <div class="acciones"><button class="btn soft sm" data-ics="${prox[0].id}">${icon('calendar', 'sm')} ${esc(t.calendario)}</button>${c.maps ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(c.maps)}">${icon('pin', 'sm')} ${esc(t.llegar)}</a>` : ''}</div>`
      : `<h3>${esc(t.sinCita)}</h3>`}
      <div class="acciones"><button class="btn" data-pedir>${icon('plus', 'sm')} ${esc(t.pedir)}</button>${c.whatsapp || c.telefono ? `<a class="btn wa" target="_blank" rel="noopener" href="${wa(c.whatsapp || c.telefono, 'Hola, soy ' + d.paciente.nombres + ' ' + d.paciente.apellidos + '.')}">${icon('whatsapp', 'sm')} WhatsApp</a>` : ''}</div></section>
    <section class="card pad"><h3>${icon('trend', 'sm')} ${esc(t.progreso)}</h3>
      <div class="anillos"><div class="anillo" style="--p:${pct}"><b>${ses.length}${indicadas ? `<small>/${indicadas}</small>` : ''}</b><span>${esc(t.sesiones)}</span></div>
      <div class="anillo dolor" style="--p:${(10 - (ultima?.eva_despues ?? primerEva ?? 10)) * 10}"><b>${ultima?.eva_despues ?? '—'}<small>/10</small></b><span>${esc(t.dolor)}</span></div></div>
      ${primerEva != null && ultima?.eva_despues != null && primerEva > ultima.eva_despues ? `<p class="center t-good"><b>${icon('trend', 'sm')} ${esc(t.dolor)} ${esc(t.mejora)}: ${primerEva} → ${ultima.eva_despues}</b></p>` : ''}
      ${ses.length > 1 ? lineaEVA(ses.map(s => [s.fecha, s.eva_antes, s.eva_despues]), { alto: 130 }) : ''}</section>
  </div>
  ${trat ? `<section class="card pad"><h3>${icon('clipboard', 'sm')} ${esc(t.trat)}</h3><p><b>${esc(trat.diagnostico || trat.motivo || '')}</b> ${estadoChip(trat.estado)}</p>
    ${trat.objetivos ? `<p><b>${esc(t.obj)}:</b> ${esc(trat.objetivos)}</p>` : ''}${trat.frecuencia ? `<p><b>${esc(t.frec)}:</b> ${esc(trat.frecuencia)}</p>` : ''}</section>` : ''}
  <section class="card pad"><h3>${icon('run', 'sm')} ${esc(t.ejercicios)}</h3>
    ${trat?.indicaciones ? `<div class="alerta info">${esc(trat.indicaciones)}</div>` : ''}
    ${notas.map(s => `<div class="linea"><small class="muted">${fecha(s.fecha)}</small><p>${esc(s.nota)}</p></div>`).join('')}
    ${!trat?.indicaciones && !notas.length ? `<p class="muted">${esc(t.sinEj)}</p>` : ''}</section>
  <div class="grid2">
    <section class="card pad"><h3>${icon('calendar', 'sm')} ${esc(t.citas)}</h3>${d.citas.slice(0, 12).map(x => `<div class="linea"><b>${fecha(x.fecha)}</b> ${hora(x.hora)} ${estadoChip(x.estado)}<small class="block muted">${esc(x.lugar || '')}</small></div>`).join('') || `<p class="muted">—</p>`}</section>
    <section class="card pad"><h3>${icon('wallet', 'sm')} ${esc(t.cuenta)}</h3>
      <div class="kpis mini"><div class="kpi"><small>${esc(t.total)}</small><b>${bs(tc)}</b></div><div class="kpi"><small>${esc(t.pagado)}</small><b>${bs(tp)}</b></div>
      <div class="kpi ${saldo > 0.01 ? 'bad' : 'good'}"><small>${esc(saldo > 0.01 ? t.debe : t.pagado)}</small><b>${bs(Math.max(0, saldo))}</b></div></div>
      ${saldo <= 0.01 ? `<p class="t-good">${icon('check', 'sm')} ${esc(t.alDia)}</p>` : ''}
      <details><summary>${esc(t.pagos)} (${d.pagos.length})</summary>${d.pagos.map(p => `<div class="linea"><b>${bs(p.monto)}</b> · ${fecha(p.fecha)} <small class="muted">N° ${esc(p.nro)} · ${esc(p.metodo || '')}</small></div>`).join('')}</details></section>
  </div>`;
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.ics) ics(d.citas.find(x => x.id == b.dataset.ics), c);
    if (b.dataset.pedir !== undefined) pedirCita(d.paciente, t);
  };
}
function pedirCita(pac, t) {
  const p = panel({ titulo: t.pedir, centro: true, cuerpo: `<form id="fped" class="grid-form">
    <label class="field full"><span>${esc(t.motivo)}</span><textarea name="motivo" required rows="3"></textarea></label>
    <label class="field"><span>${esc(t.fechaPref)}</span><input type="date" name="fecha" min="${hoy()}" value="${hoy()}"></label>
    <label class="field"><span>${esc(t.horaPref)}</span><select name="hora"><option>${esc(t.manana)}</option><option>${esc(t.tarde)}</option></select></label>
    <label class="field full"><span>${esc(t.lugar)}</span><select name="lugar"><option>Consultorio</option><option>Domicilio</option><option>Hotel</option></select></label></form>`,
    pie: `<button class="btn" form="fped">${icon('send', 'sm')} ${esc(t.enviar)}</button>` });
  $('#fped', p.el).onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try {
      await api.insertPublic('solicitudes', { tipo: 'cita_paciente', paciente_id: pac.id, nombre: `${pac.nombres} ${pac.apellidos}`, telefono: pac.telefono, email: pac.email,
        idioma: pac.idioma, motivo: f.motivo.value, preferencia_fecha: f.fecha.value || null, preferencia_hora: f.hora.value, lugar: f.lugar.value, estado: 'Nueva' });
      p.cerrar(); toast(t.enviado, 'ok');
    } catch (err) { errorToast(err); }
  };
}

// ===================================================================== MÉDICO
export async function portalMedico(el) {
  const d = await api.rpc('portal_medico');
  const m = d.medico; const pend = Number(d.comision_total) - Number(d.liquidado);
  const enTrat = d.pacientes.filter(p => p.tratamiento?.estado === 'En tratamiento').length;
  const mes = hoy().slice(0, 7);
  const sesMes = d.pacientes.reduce((s, p) => s + p.eva.filter(e => String(e[0]).startsWith(mes)).length, 0);
  const comTxt = p => p.comision_tipo === 'porcentaje' ? `${p.comision_valor} %` : p.comision_tipo === 'fijo_sesion' ? `Bs ${p.comision_valor}/sesión` : 'Sin comisión';
  el.innerHTML = `<section class="portal-hero medico"><div><p class="muted">Bienvenido,</p><h2>${esc(m.nombre)}</h2><p class="muted">${esc(m.especialidad || '')}${m.centro ? ' · ' + esc(m.centro) : ''}</p></div>
    <button class="btn accent" data-derivar>${icon('send', 'sm')} Derivar un paciente</button></section>
  <div class="kpis"><div class="kpi"><small>Pacientes derivados</small><b>${d.pacientes.length}</b></div><div class="kpi"><small>En tratamiento</small><b>${enTrat}</b></div>
    <div class="kpi"><small>Sesiones este mes</small><b>${sesMes}</b></div><div class="kpi"><small>Comisión generada</small><b>${bs(d.comision_total)}</b></div>
    <div class="kpi good"><small>Recibido</small><b>${bs(d.liquidado)}</b></div><div class="kpi ${pend > 0.01 ? 'warn' : ''}"><small>Pendiente de recibir</small><b>${bs(pend)}</b></div></div>
  <div class="toolbar"><div class="seg"><button class="on" data-f="todos">Todos</button><button data-f="trat">En tratamiento</button><button data-f="alta">De alta</button><button data-f="faltas">Con inasistencias</button></div></div>
  <div class="cards-grid" id="mp"></div>
  <section class="card pad"><h3>${icon('cash', 'sm')} Pagos de comisión recibidos</h3>${d.liquidaciones.map(l => `<div class="linea"><b>${bs(l.monto)}</b> · ${fecha(l.fecha)} <small class="muted">${esc(l.periodo || '')} ${esc(l.metodo || '')}</small></div>`).join('') || '<p class="muted">Aún no hay pagos registrados.</p>'}</section>`;
  const pintar = f => {
    const l = d.pacientes.filter(p => f === 'todos' || (f === 'trat' && p.tratamiento?.estado === 'En tratamiento') || (f === 'alta' && p.tratamiento?.estado === 'Alta') || (f === 'faltas' && p.faltas));
    $('#mp', el).innerHTML = l.map(p => {
      const ind = Number(p.tratamiento?.indicadas) || 0;
      const asis = p.sesiones + p.faltas ? Math.round(p.sesiones / (p.sesiones + p.faltas) * 100) : 100;
      return `<article class="card pad mp-card"><div class="trat-h"><div class="persona">${avatar(p.nombre)}<div><b>${esc(p.nombre)}</b><small>Desde ${fecha(p.desde)} · ${esc(comTxt(p))}</small></div></div>
        ${p.tratamiento ? estadoChip(p.tratamiento.estado) : '<span class="chip warn">Por evaluar</span>'}</div>
        ${p.tratamiento?.diagnostico ? `<p class="small"><b>Diagnóstico fisioterapéutico:</b> ${esc(p.tratamiento.diagnostico)}</p>` : ''}
        <div class="mp-stats"><div><small>Sesiones</small><b>${p.sesiones}${ind ? '/' + ind : ''}</b>${ind ? progreso(p.sesiones, ind) : ''}</div>
          <div><small>Asistencia</small><b class="${asis < 80 ? 't-bad' : 't-good'}">${asis} %</b><small>${p.faltas} faltas</small></div>
          <div><small>Última</small><b class="t-sm">${p.ultima ? fecha(p.ultima) : '—'}</b></div><div><small>Próxima</small><b class="t-sm">${p.proxima ? fecha(p.proxima.slice(0, 10)) + ' ' + p.proxima.slice(11) : '—'}</b></div></div>
        ${p.eva.length > 1 ? lineaEVA(p.eva, { alto: 110 }) : ''}
        ${(p.tratamiento?.plan || []).length ? `<div class="chips">${p.tratamiento.plan.map(x => `<span class="chip">${esc(x)}</span>`).join('')}</div>` : ''}
        ${p.evoluciones.filter(e => e.texto).length ? `<details><summary>Últimas evoluciones</summary>${p.evoluciones.filter(e => e.texto).map(e => `<div class="linea"><small class="muted">Sesión ${esc(e.numero || '')} · ${fecha(e.fecha)}</small><p>${esc(e.texto)}</p></div>`).join('')}</details>` : ''}
        ${p.tratamiento?.alta ? `<div class="alerta good small">${icon('check', 'sm')} Alta: ${esc(p.tratamiento.alta.alta_motivo || '')} ${p.tratamiento.alta.estado_final ? '· ' + esc(p.tratamiento.alta.estado_final) : ''}</div>` : ''}
        <p class="small">Comisión generada: <b>${bs(p.comision)}</b></p></article>`;
    }).join('') || vacio('Aún no hay pacientes en esta lista', 'users');
  };
  pintar('todos');
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.f) { $$('.seg button', el).forEach(x => x.classList.toggle('on', x === b)); pintar(b.dataset.f); }
    if (b.dataset.derivar !== undefined) derivar(m);
  };
}
function derivar(m) {
  const p = panel({ titulo: 'Derivar un paciente', centro: true, cuerpo: `<p class="small muted">El consultorio recibirá la derivación al instante y contactará al paciente. Podrá seguir su avance aquí.</p>
    <form id="fder" class="grid-form"><label class="field full"><span>Nombre del paciente <b class="req">*</b></span><input name="nombre" required></label>
    <label class="field"><span>Celular del paciente <b class="req">*</b></span><input name="telefono" type="tel" required></label>
    <label class="field"><span>Lugar de atención</span><select name="lugar"><option>Consultorio</option><option>Domicilio</option><option>Hospital</option><option>Clínica</option></select></label>
    <label class="field full"><span>Diagnóstico / indicación <b class="req">*</b></span><textarea name="motivo" required rows="3" placeholder="Ej. Post fractura de radio distal, 6 semanas de yeso. Rehabilitación de muñeca."></textarea></label></form>`,
    pie: `<button class="btn" form="fder">${icon('send', 'sm')} Enviar derivación</button>` });
  $('#fder', p.el).onsubmit = async e => {
    e.preventDefault(); const f = e.target;
    try {
      await api.insertPublic('solicitudes', { tipo: 'derivacion', medico_id: m.id, nombre: f.nombre.value, telefono: f.telefono.value, motivo: f.motivo.value, lugar: f.lugar.value,
        comision_tipo: m.comision_tipo, comision_valor: m.comision_valor, estado: 'Nueva' });
      p.cerrar(); toast('Derivación enviada. ¡Gracias por su confianza!', 'ok');
    } catch (err) { errorToast(err); }
  };
}
