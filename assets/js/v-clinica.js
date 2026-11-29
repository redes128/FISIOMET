// Vistas clínicas: pacientes, ficha, sesiones, agenda, estudios
import { api } from './db.js';
import { icon } from './icons.js';
import * as D from './defs.js';
import { S, cargarCatalogos, invalidar, puede, opciones, etiquetaPac, nombrePac, log, ir } from './ctx.js';
import { esc, $, $$, bs, fecha, fechaLarga, diaCorto, hora, edad, hoy, sumarDias, toast, errorToast, panel, confirmar, abrirForm, tabla, vacio,
  avatar, estadoChip, lineaEVA, progreso, wa, norm, imprimir, isoDe } from './ui.js';
import { formPago, formCargo, saldoPaciente } from './v-finanzas.js';

const seguro = p => p.catch(() => []);
const ext = p => p && p.nacionalidad && !/bolivian/i.test(p.nacionalidad);

// ===================================================================== PACIENTES
export async function pacientes(el, _, params) {
  await cargarCatalogos(true);
  const [fichas, sesiones, cargos, pagos] = await Promise.all([
    puede('clinico') ? seguro(api.list('fichas', { order: 'fecha.desc' })) : [],
    puede('clinico') ? seguro(api.list('sesiones', { order: 'fecha.desc' })) : [],
    puede('cuentas') ? seguro(api.list('cargos')) : [], puede('cuentas') ? seguro(api.list('pagos')) : [],
  ]);
  const ultFicha = {}; fichas.forEach(f => { ultFicha[f.paciente_id] ||= f; });
  const ultSes = {}; sesiones.forEach(s => { ultSes[s.paciente_id] ||= s.fecha; });
  const saldo = {}; cargos.forEach(c => saldo[c.paciente_id] = (saldo[c.paciente_id] || 0) + Number(c.total || 0));
  pagos.forEach(p => { if (p.paciente_id) saldo[p.paciente_id] = (saldo[p.paciente_id] || 0) - Number(p.monto || 0); });
  const lista = S.cat.pacientes;
  const filtros = [['todos', 'Todos', () => true], ['trat', 'En tratamiento', p => ultFicha[p.id]?.estado === 'En tratamiento'],
    ['deuda', 'Con deuda', p => (saldo[p.id] || 0) > 0.01], ['deriv', 'Derivados por médico', p => p.medico_id], ['ext', 'Extranjeros', ext]]
    .filter(f => (f[0] !== 'trat' || puede('clinico')) && (f[0] !== 'deuda' || puede('cuentas')));
  let filtro = 'todos', texto = '';
  el.innerHTML = `<div class="page-head"><div><h2>Pacientes</h2><p class="muted">${lista.length} registrados</p></div>
    <div class="acciones">${puede('pacientes') ? `<button class="btn" id="nuevo">${icon('userPlus', 'sm')} Nuevo paciente</button>` : ''}</div></div>
    <div class="toolbar"><div class="input-ic">${icon('search', 'sm')}<input class="input" id="q" placeholder="Nombre, CI, pasaporte, teléfono o código"></div>
    <div class="seg" role="tablist">${filtros.map(f => `<button data-f="${f[0]}" class="${f[0] === 'todos' ? 'on' : ''}">${f[1]}</button>`).join('')}</div></div>
    <div id="lista"></div>`;
  const pintar = () => {
    const f = filtros.find(x => x[0] === filtro)[2]; const t = norm(texto);
    const rows = lista.filter(f).filter(p => !t || norm(`${p.nombres} ${p.apellidos} ${p.apellidos} ${p.nombres} ${p.ci} ${p.telefono} ${p.codigo}`).includes(t));
    $('#lista', el).innerHTML = tabla([
      { t: 'Paciente', f: p => `<a class="persona" href="#/paciente/${p.id}">${avatar(p.nombres + ' ' + p.apellidos)}<div><b>${esc(p.apellidos)}, ${esc(p.nombres)}</b>
        <small>${esc(p.codigo)} · ${esc(p.tipo_doc || 'CI')} ${esc(p.ci || '—')}${ext(p) ? ` · <span class="chip info">${icon('globe', 'sm')} ${esc(p.nacionalidad)}</span>` : ''}</small></div></a>` },
      { t: 'Contacto', f: p => p.telefono ? `<a class="btn sm ghost" target="_blank" rel="noopener" href="${wa(p.telefono)}">${icon('whatsapp', 'sm')} ${esc(p.telefono)}</a>` : '—' },
      ...(puede('clinico') ? [{ t: 'Tratamiento', f: p => ultFicha[p.id] ? `${estadoChip(ultFicha[p.id].estado)}<small class="block muted">${esc((ultFicha[p.id].diagnostico_fisio || ultFicha[p.id].motivo || '').slice(0, 42))}</small>` : '<span class="muted">Sin ficha</span>' },
        { t: 'Última sesión', f: p => ultSes[p.id] ? fecha(ultSes[p.id]) : '—', cls: 'nowrap' }] : []),
      { t: 'Derivado por', f: p => p.medico_id ? `<span class="chip brand">${icon('stethoscope', 'sm')} ${esc(S.cat.M[p.medico_id]?.nombre || '')}</span>` : '<span class="muted">—</span>' },
      ...(puede('cuentas') ? [{ t: 'Saldo', cls: 'num r', f: p => (saldo[p.id] || 0) > 0.01 ? `<b class="t-bad">${bs(saldo[p.id])}</b>` : '<span class="t-good">Al día</span>' }] : []),
    ], rows.map(p => ({ ...p, _attr: `data-href="#/paciente/${p.id}"` })), { vacioTxt: texto ? 'No se encontró ningún paciente' : 'Aún no hay pacientes', clase: 'clickable' });
  };
  pintar();
  $('#q', el).addEventListener('input', e => { texto = e.target.value; pintar(); });
  $$('.seg button', el).forEach(b => b.onclick = () => { filtro = b.dataset.f; $$('.seg button', el).forEach(x => x.classList.toggle('on', x === b)); pintar(); });
  $('#lista', el).addEventListener('click', e => { const tr = e.target.closest('tr[data-href]'); if (tr && !e.target.closest('a,button')) location.hash = tr.dataset.href; });
  $('#nuevo', el) && ($('#nuevo', el).onclick = () => formPaciente());
  if (params.nuevo) formPaciente(null, { nombres: params.nombre || '', telefono: params.tel || '' }, params.cita, params.sol);
}

export function formPaciente(p = null, previo = {}, citaId = null, solicitudId = null) {
  const v = p ? { ...p } : { tipo_doc: 'CI', nacionalidad: 'Boliviana', idioma: 'es', ciudad: 'Sucre', seguro: 'Particular', comision_tipo: 'ninguna', comision_valor: 0, ...previo };
  abrirForm({
    titulo: p ? 'Editar paciente' : 'Nuevo paciente', secciones: D.PACIENTE, valores: v, op: opciones(), ancho: true,
    alMontar(form) {
      const med = form.medico_id, tipo = form.comision_tipo, val = form.comision_valor, ref = form.referido_por;
      med.addEventListener('change', () => {
        const m = S.cat.M[med.value];
        if (m) { tipo.value = m.comision_tipo || 'porcentaje'; val.value = m.comision_valor ?? 10; ref.value = 'Médico derivante'; }
        else { tipo.value = 'ninguna'; val.value = 0; }
      });
      const td = form.tipo_doc, nac = form.nacionalidad;
      td.addEventListener('change', () => { if (td.value !== 'CI' && /bolivian/i.test(nac.value)) nac.value = ''; });
    },
    async onGuardar(x) {
      if (x.ci) {
        const dup = S.cat.pacientes.find(o => o.ci === x.ci && o.id !== p?.id);
        if (dup && !(await confirmar(`Ya existe ${dup.nombres} ${dup.apellidos} (${dup.codigo}) con ese documento. ¿Guardar de todas formas?`))) return false;
      }
      if (!x.medico_id) { x.comision_tipo = 'ninguna'; x.comision_valor = 0; }
      x.comision_valor = Number(x.comision_valor) || 0;
      let r;
      if (p) { r = await api.update('pacientes', p.id, x); log(`Editó paciente ${p.codigo}`); }
      else {
        r = await api.insert('pacientes', { ...x, activo: true });
        log(`Registró paciente ${r.codigo}`);
        if (citaId) await api.update('citas', citaId, { paciente_id: r.id });
        if (solicitudId) await api.update('solicitudes', solicitudId, { estado: 'Contactada', paciente_id: r.id });
      }
      invalidar(); await cargarCatalogos(true);
      toast('Paciente guardado', 'ok');
      ir('#/paciente/' + r.id);
    },
  });
}

// ===================================================================== PACIENTE (detalle)
export async function paciente(el, [id], params) {
  id = Number(id);
  await cargarCatalogos();
  const p = await api.get('pacientes', id);
  if (!p) { el.innerHTML = vacio('Paciente no encontrado', 'user'); return; }
  const [fichas, sesiones, citas, cargos, pagos, archivos, perfiles] = await Promise.all([
    puede('clinico') ? seguro(api.list('fichas', { eq: { paciente_id: id }, order: 'fecha.desc,id.desc' })) : [],
    puede('clinico') ? seguro(api.list('sesiones', { eq: { paciente_id: id }, order: 'fecha.desc,id.desc' })) : [],
    seguro(api.list('citas', { eq: { paciente_id: id }, order: 'fecha.desc,hora.desc' })),
    seguro(api.list('cargos', { eq: { paciente_id: id }, order: 'fecha.desc,id.desc' })),
    seguro(api.list('pagos', { eq: { paciente_id: id }, order: 'fecha.desc,id.desc' })),
    puede('archivos') ? seguro(api.list('archivos', { eq: { paciente_id: id }, order: 'fecha.desc,id.desc' })) : [],
    puede('usuarios') ? seguro(api.list('perfiles', { eq: { paciente_id: id } })) : [],
  ]);
  const tc = cargos.reduce((s, c) => s + Number(c.total || 0), 0), tp = pagos.reduce((s, c) => s + Number(c.monto || 0), 0), saldo = tc - tp;
  const med = p.medico_id ? S.cat.M[p.medico_id] : null;
  const fActiva = fichas.find(f => f.estado !== 'Alta');
  const sesAsc = [...sesiones].reverse();
  const prox = citas.filter(c => c.fecha >= hoy() && ['Programada', 'Confirmada'].includes(c.estado)).reverse();
  const tabs = [['resumen', 'Resumen', 'dashboard'], ...(puede('clinico') ? [['trat', 'Tratamientos', 'clipboard'], ['ses', `Sesiones (${sesiones.length})`, 'activity']] : []),
    ['citas', 'Citas', 'calendar'], ...(puede('cuentas') || puede('caja') ? [['cuenta', 'Cuenta', 'wallet']] : []),
    ...(puede('archivos') ? [['arch', `Estudios (${archivos.length})`, 'folder']] : []), ['datos', 'Datos', 'user']];
  const tab = params.tab || 'resumen';
  const comTxt = med ? (p.comision_tipo === 'porcentaje' ? `${p.comision_valor}% de cada pago` : p.comision_tipo === 'fijo_sesion' ? `Bs ${p.comision_valor} por sesión` : 'sin comisión') : '';

  el.innerHTML = `
  <a href="#/pacientes" class="migas">${icon('chevronLeft', 'sm')} Pacientes</a>
  <section class="ficha-head card">
    <div class="fh-id">${avatar(p.nombres + ' ' + p.apellidos)}<div>
      <h2>${esc(p.nombres)} ${esc(p.apellidos)}</h2>
      <div class="fh-meta"><span class="chip">${esc(p.codigo)}</span>${p.fecha_nac ? `<span>${esc(edad(p.fecha_nac))}</span>` : ''}<span>${esc(p.tipo_doc || 'CI')} ${esc(p.ci || '—')} ${esc(p.ci_ext || '')}</span>
        ${ext(p) ? `<span class="chip info">${icon('globe', 'sm')} ${esc(p.nacionalidad)} · ${esc((D.IDIOMAS.find(i => i[0] === p.idioma) || [, ''])[1])}</span>` : ''}
        ${fActiva ? estadoChip(fActiva.estado) : ''}${perfiles.length ? `<span class="chip accent">${icon('smartphone', 'sm')} Usa la app</span>` : ''}</div>
      ${med ? `<div class="fh-med">${icon('stethoscope', 'sm')} Derivado por <a href="#/medico/${med.id}">${esc(med.nombre)}</a> · <span class="muted">${esc(comTxt)}</span></div>` : ''}
    </div></div>
    <div class="fh-acc">
      ${p.telefono ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${wa(p.telefono, `Hola ${p.nombres}, le saludamos de Fisiomet.`)}">${icon('whatsapp', 'sm')} WhatsApp</a>` : ''}
      ${puede('agenda') ? `<button class="btn soft sm" data-a="cita">${icon('calendar', 'sm')} Cita</button>` : ''}
      ${puede('clinico') ? `<button class="btn sm" data-a="sesion">${icon('activity', 'sm')} Registrar sesión</button>` : ''}
      ${puede('caja') ? `<button class="btn accent sm" data-a="cobrar">${icon('cash', 'sm')} Cobrar</button>` : ''}
      ${puede('usuarios') ? `<button class="btn ghost sm" data-a="acceso">${icon('key', 'sm')} ${perfiles.length ? 'Acceso app' : 'Crear acceso app'}</button>` : ''}
      ${puede('pacientes') ? `<button class="btn ghost sm" data-a="editar">${icon('edit', 'sm')} Editar</button>` : ''}
    </div>
  </section>
  <div class="kpis mini">
    ${puede('clinico') ? `<div class="kpi"><small>Sesiones</small><b>${sesiones.length}${fActiva?.datos?.sesiones_indicadas ? `<span class="muted"> / ${fActiva.datos.sesiones_indicadas}</span>` : ''}</b>
      ${fActiva?.datos?.sesiones_indicadas ? progreso(sesiones.filter(s => s.ficha_id === fActiva.id).length, fActiva.datos.sesiones_indicadas) : ''}</div>
    <div class="kpi"><small>Dolor actual (EVA)</small><b>${sesiones[0]?.eva_despues ?? fActiva?.datos?.eva ?? '—'}<span class="muted">/10</span></b></div>` : ''}
    <div class="kpi"><small>Próxima cita</small><b class="t-sm">${prox[0] ? `${fechaLarga(prox[0].fecha)} · ${hora(prox[0].hora)}` : 'Sin cita'}</b></div>
    ${puede('cuentas') || puede('caja') ? `<div class="kpi ${saldo > 0.01 ? 'bad' : 'good'}"><small>${saldo > 0.01 ? 'Debe' : 'Saldo'}</small><b>${bs(Math.abs(saldo))}</b></div>` : ''}
  </div>
  <div class="tabs" role="tablist">${tabs.map(([k, n, ic]) => `<button role="tab" data-tab="${k}" class="${k === tab ? 'on' : ''}">${icon(ic, 'sm')} ${esc(n)}</button>`).join('')}</div>
  <div id="tabc"></div>`;

  const T = {
    resumen: () => `<div class="grid2">
      ${puede('clinico') ? `<div class="card pad"><h3>${icon('activity', 'sm')} Evolución del dolor</h3>${lineaEVA(sesAsc.map(s => [s.fecha, s.eva_antes, s.eva_despues]))}</div>
      <div class="card pad"><h3>${icon('clipboard', 'sm')} ${fActiva ? 'Tratamiento actual' : fichas[0] ? 'Último tratamiento' : 'Tratamiento'}</h3>${(fActiva || fichas[0]) ? `<p><b>${esc((fActiva || fichas[0]).diagnostico_fisio || '')}</b> ${fActiva ? '' : estadoChip('Alta')}</p><p class="muted">${esc((fActiva || fichas[0]).motivo || '')}</p>
        <div class="chips">${((fActiva || fichas[0]).datos?.plan_tecnicas || []).map(t => `<span class="chip accent">${esc(t)}</span>`).join('')}</div>
        <p class="small"><b>Frecuencia:</b> ${esc((fActiva || fichas[0]).datos?.frecuencia || '—')} · <b>Indicadas:</b> ${esc((fActiva || fichas[0]).datos?.sesiones_indicadas || '—')}</p>
        ${((fActiva || fichas[0]).datos?.banderas_rojas || []).length ? `<div class="alerta bad">${icon('alert', 'sm')} Banderas rojas: ${esc((fActiva || fichas[0]).datos.banderas_rojas.join(', '))}</div>` : ''}`
        : vacio('Sin tratamiento activo', 'clipboard', `<button class="btn sm" data-a="ficha">${icon('plus', 'sm')} Nueva ficha de evaluación</button>`)}</div>` : ''}
      <div class="card pad"><h3>${icon('calendar', 'sm')} Próximas citas</h3>${prox.length ? prox.map(c => `<div class="linea"><b>${esc(fechaLarga(c.fecha))}</b> ${esc(hora(c.hora))} ${estadoChip(c.estado)}<small class="muted block">${esc(c.lugar || '')} · ${esc(S.cat.P[c.profesional_id]?.nombre || '')}</small></div>`).join('') : '<p class="muted">Sin citas próximas</p>'}</div>
      <div class="card pad"><h3>${icon('phone', 'sm')} Contacto</h3><p>${esc(p.telefono || '—')}${p.telefono2 ? ' · ' + esc(p.telefono2) : ''}<br>${esc(p.email || '')}</p>
        <p class="small muted">${esc([p.direccion, p.ciudad].filter(Boolean).join(', '))}${p.alojamiento ? '<br>Alojamiento: ' + esc(p.alojamiento) : ''}</p>
        ${p.contacto_emerg_nombre ? `<p class="small"><b>Emergencia:</b> ${esc(p.contacto_emerg_nombre)} ${esc(p.contacto_emerg_tel || '')}</p>` : ''}
        ${p.observaciones ? `<div class="alerta info">${esc(p.observaciones)}</div>` : ''}</div>
    </div>`,
    trat: () => `<div class="sec-head"><h3>Fichas de evaluación y tratamientos</h3><button class="btn sm" data-a="ficha">${icon('plus', 'sm')} Nueva ficha</button></div>
      ${fichas.length ? fichas.map(f => {
        const n = sesiones.filter(s => s.ficha_id === f.id).length;
        return `<article class="card pad trat"><div class="trat-h"><div><b>${esc(f.diagnostico_fisio || f.motivo || 'Evaluación')}</b>
          <small class="muted block">${fecha(f.fecha)} · ${esc(S.cat.P[f.profesional_id]?.nombre || '')} · ${n} sesiones${f.datos?.sesiones_indicadas ? ' de ' + f.datos.sesiones_indicadas : ''}</small></div>${estadoChip(f.estado)}</div>
          ${f.datos?.sesiones_indicadas ? progreso(n, f.datos.sesiones_indicadas) : ''}
          <div class="acciones"><button class="btn ghost sm" data-ficha-ver="${f.id}">${icon('eye', 'sm')} Ver / imprimir</button><button class="btn ghost sm" data-ficha-ed="${f.id}">${icon('edit', 'sm')} Editar</button>
          <button class="btn ${f.estado === 'Alta' ? 'ghost' : 'soft'} sm" data-ficha-alta="${f.id}">${icon(f.estado === 'Alta' ? 'refresh' : 'check', 'sm')} ${f.estado === 'Alta' ? 'Reabrir' : 'Dar de alta'}</button></div></article>`;
      }).join('') : vacio('Aún no tiene ficha de evaluación', 'clipboard')}`,
    ses: () => `<div class="sec-head"><h3>Sesiones (evolución SOAP)</h3><button class="btn sm" data-a="sesion">${icon('plus', 'sm')} Nueva sesión</button></div>
      ${sesiones.length ? `<div class="timeline">${sesiones.map(s => `<article class="tl-item"><div class="tl-dot"></div><div class="card pad">
        <div class="trat-h"><div><b>Sesión ${esc(s.numero || '')}</b> · ${fecha(s.fecha)} ${hora(s.hora)} <small class="muted">· ${esc(S.cat.P[s.profesional_id]?.nombre || '')}</small></div>
        ${s.eva_antes != null ? `<span class="chip ${s.eva_despues < s.eva_antes ? 'good' : ''}">EVA ${s.eva_antes} → ${s.eva_despues ?? '—'}</span>` : ''}</div>
        <div class="chips">${(s.datos?.tecnicas || []).map(t => `<span class="chip">${esc(t)}</span>`).join('')}</div>
        <dl class="soap">${[['S', s.datos?.subjetivo], ['O', s.datos?.tratamiento], ['A', s.datos?.evolucion], ['P', s.datos?.plan]].filter(x => x[1]).map(([k, t]) => `<dt>${k}</dt><dd>${esc(t)}</dd>`).join('')}</dl>
        ${s.nota_paciente ? `<div class="alerta info small">${icon('smartphone', 'sm')} Para el paciente: ${esc(s.nota_paciente)}</div>` : ''}
        <div class="acciones"><button class="btn ghost sm" data-ses-ed="${s.id}">${icon('edit', 'sm')} Editar</button><button class="btn ghost sm" data-ses-del="${s.id}">${icon('trash', 'sm')}</button></div>
      </div></article>`).join('')}</div>` : vacio('Sin sesiones registradas', 'activity')}`,
    citas: () => `<div class="sec-head"><h3>Citas</h3>${puede('agenda') ? `<button class="btn sm" data-a="cita">${icon('plus', 'sm')} Nueva cita</button>` : ''}</div>
      ${tabla([{ t: 'Fecha', f: c => `<b>${fecha(c.fecha)}</b> ${hora(c.hora)}`, cls: 'nowrap' }, { t: 'Estado', f: c => estadoChip(c.estado) },
        { t: 'Lugar', f: c => esc(c.lugar || '') }, { t: 'Profesional', f: c => esc(S.cat.P[c.profesional_id]?.nombre || '') }, { t: 'Motivo', f: c => esc(c.motivo || '') },
        ...(puede('agenda') ? [{ t: '', f: c => `<button class="btn ghost sm" data-cita-ed="${c.id}">${icon('edit', 'sm')}</button>` }] : [])], citas, { vacioTxt: 'Sin citas' })}`,
    cuenta: () => `<div class="kpis mini"><div class="kpi"><small>Total servicios</small><b>${bs(tc)}</b></div><div class="kpi"><small>Total pagado</small><b>${bs(tp)}</b></div>
      <div class="kpi ${saldo > 0.01 ? 'bad' : 'good'}"><small>${saldo > 0.01 ? 'Saldo pendiente' : saldo < -0.01 ? 'A favor del paciente' : 'Al día'}</small><b>${bs(Math.abs(saldo))}</b></div></div>
      <div class="acciones">${puede('cuentas') || puede('clinico') ? `<button class="btn soft sm" data-a="cargo">${icon('plus', 'sm')} Agregar cargo</button>` : ''}
        ${puede('caja') ? `<button class="btn accent sm" data-a="cobrar">${icon('cash', 'sm')} Registrar pago</button>` : ''}
        <button class="btn ghost sm" data-a="estado">${icon('printer', 'sm')} Estado de cuenta</button>
        ${saldo > 0.01 && p.telefono ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${wa(p.telefono, `Hola ${p.nombres}, le saludamos de Fisiomet. Le recordamos que tiene un saldo pendiente de ${bs(saldo)}. ¡Gracias!`)}">${icon('whatsapp', 'sm')} Recordar pago</a>` : ''}</div>
      <div class="grid2"><div><h3>Servicios / cargos</h3>${tabla([{ t: 'Fecha', f: c => fecha(c.fecha) }, { t: 'Detalle', f: c => esc(c.descripcion || '') }, { t: 'Total', cls: 'num r', f: c => bs(c.total) },
        ...(puede('cuentas') ? [{ t: '', f: c => `<button class="btn ghost sm" data-cargo-ed="${c.id}">${icon('edit', 'sm')}</button>` }] : [])], cargos, { vacioTxt: 'Sin cargos' })}</div>
      <div><h3>Pagos</h3>${tabla([{ t: 'Recibo', f: c => `N° ${esc(c.nro_recibo)}` }, { t: 'Fecha', f: c => fecha(c.fecha) }, { t: 'Método', f: c => esc(c.metodo || '') + (c.moneda && c.moneda !== 'BOB' ? ` <span class="chip">${esc(c.moneda)} ${esc(c.monto_moneda || '')}</span>` : '') },
        { t: 'Monto', cls: 'num r', f: c => bs(c.monto) }, { t: '', f: c => `<button class="btn ghost sm" data-recibo="${c.id}" title="Recibo">${icon('receipt', 'sm')}</button>` }], pagos, { vacioTxt: 'Sin pagos' })}</div></div>`,
    arch: () => `<form class="card pad subir" id="fsubir"><h3>${icon('upload', 'sm')} Subir estudios</h3><div class="grid-form">
      <label class="field"><span>Tipo</span><select name="tipo">${D.TIPOS_ARCHIVO.map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
      <label class="field"><span>Fecha del estudio</span><input type="date" name="fecha" value="${hoy()}"></label>
      <label class="field full"><span>Descripción</span><input name="descripcion" placeholder="Ej. Resonancia de rodilla derecha"></label>
      <label class="field full drop"><input type="file" name="archivos" multiple accept="image/*,application/pdf,video/*,.dcm,.zip" capture="environment">
        <span>${icon('image')} Toque para elegir archivos o tomar una foto con el celular</span></label></div>
      <button class="btn">${icon('upload', 'sm')} Subir</button></form>
      <div class="galeria-arch">${archivos.length ? archivos.map(a => `<div class="arch card"><span class="arch-ic">${icon(/\.(jpe?g|png|webp|gif)$/i.test(a.nombre || '') ? 'image' : /\.pdf$/i.test(a.nombre || '') ? 'file' : 'folder', 'lg')}</span>
        <div><b>${esc(a.tipo)}</b><small class="block muted">${fecha(a.fecha)} · ${esc(a.descripcion || a.nombre || '')}</small></div>
        <div class="acciones"><button class="btn ghost sm" data-arch-ver="${a.id}">${icon('eye', 'sm')}</button><button class="btn ghost sm" data-arch-del="${a.id}">${icon('trash', 'sm')}</button></div></div>`).join('') : vacio('Sin estudios cargados', 'folder')}</div>`,
    datos: () => `<div class="card pad"><dl class="datos">${D.PACIENTE.flatMap(([, cs]) => cs).map(c => {
      let v = p[c.n]; if (c.n === 'medico_id') v = med?.nombre; if (c.n === 'fecha_nac') v = fecha(v); if (c.n === 'idioma') v = (D.IDIOMAS.find(i => i[0] === v) || [, v])[1];
      if (c.n === 'comision_tipo') v = (D.COMISION_TIPOS.find(i => i[0] === v) || [, v])[1];
      return v ? `<dt>${esc(c.l)}</dt><dd>${esc(v)}</dd>` : '';
    }).join('')}<dt>Registrado</dt><dd>${fecha(p.creado)}</dd></dl></div>`,
  };
  const pintar = k => { $('#tabc', el).innerHTML = T[k](); $$('.tabs button', el).forEach(b => b.classList.toggle('on', b.dataset.tab === k)); };
  pintar(tabs.some(t => t[0] === tab) ? tab : 'resumen');
  $$('.tabs button', el).forEach(b => b.onclick = () => { history.replaceState(null, '', `#/paciente/${id}?tab=${b.dataset.tab}`); pintar(b.dataset.tab); });
  const recargar = t => paciente(el, [id], { tab: t || $('.tabs .on', el)?.dataset.tab });

  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b || !el.contains(b)) return;
    const d = b.dataset;
    try {
      if (d.a === 'editar') formPaciente(p);
      else if (d.a === 'cita') formCita({ paciente_id: id, telefono: p.telefono, lugar: 'Consultorio' }, () => recargar('citas'));
      else if (d.a === 'sesion') formSesion(p, null, null, () => recargar('ses'));
      else if (d.a === 'ficha') formFicha(p, null, () => recargar('trat'));
      else if (d.a === 'cobrar') formPago({ paciente_id: id, monto: saldo > 0 ? Math.round(saldo * 100) / 100 : null }, () => recargar('cuenta'));
      else if (d.a === 'cargo') formCargo(id, null, () => recargar('cuenta'));
      else if (d.a === 'estado') imprimirEstado(p, cargos, pagos, tc, tp);
      else if (d.a === 'acceso') { const { formAccesoPaciente } = await import('./v-admin.js'); formAccesoPaciente(p, perfiles[0], () => recargar()); }
      else if (d.fichaVer) verFicha(fichas.find(f => f.id == d.fichaVer), p, sesiones);
      else if (d.fichaEd) formFicha(p, fichas.find(f => f.id == d.fichaEd), () => recargar('trat'));
      else if (d.fichaAlta) formAlta(fichas.find(f => f.id == d.fichaAlta), sesiones, () => recargar('trat'));
      else if (d.sesEd) formSesion(p, sesiones.find(s => s.id == d.sesEd), null, () => recargar('ses'));
      else if (d.sesDel) { if (await confirmar('¿Eliminar esta sesión? El cobro asociado se mantiene en la cuenta.', { peligro: true, ok: 'Eliminar' })) { await api.remove('sesiones', d.sesDel); log(`Eliminó sesión ${d.sesDel} de ${p.codigo}`); recargar('ses'); } }
      else if (d.citaEd) formCita(citas.find(c => c.id == d.citaEd), () => recargar('citas'));
      else if (d.cargoEd) formCargo(id, cargos.find(c => c.id == d.cargoEd), () => recargar('cuenta'));
      else if (d.recibo) { const { imprimirRecibo } = await import('./v-finanzas.js'); imprimirRecibo(pagos.find(x => x.id == d.recibo), p); }
      else if (d.archVer) { const a = archivos.find(x => x.id == d.archVer); window.open(await api.urlArchivo(a.ruta), '_blank'); }
      else if (d.archDel) {
        if (await confirmar('¿Eliminar este estudio?', { peligro: true, ok: 'Eliminar' })) {
          const a = archivos.find(x => x.id == d.archDel); await api.borrarArchivo(a.ruta); await api.remove('archivos', a.id); log(`Eliminó estudio de ${p.codigo}`); recargar('arch');
        }
      }
    } catch (err) { errorToast(err); }
  };
  el.onsubmit = async e => {
    if (e.target.id !== 'fsubir') return;
    e.preventDefault();
    const f = e.target; const files = [...f.archivos.files];
    if (!files.length) { toast('Elija al menos un archivo', 'error'); return; }
    const btn = $('button', f); btn.disabled = true; btn.innerHTML = 'Subiendo…';
    try {
      for (const file of files) {
        const limpio = norm(file.name).replace(/[^a-z0-9._-]+/g, '_').slice(-60);
        const ruta = `${p.codigo}/${f.fecha.value}_${Date.now()}_${limpio}`;
        await api.subir(ruta, file);
        await api.insert('archivos', { paciente_id: id, fecha: f.fecha.value, tipo: f.tipo.value, descripcion: f.descripcion.value, nombre: file.name, ruta, tamano: file.size });
      }
      log(`Subió ${files.length} estudio(s) a ${p.codigo}`); toast(`${files.length} archivo(s) guardado(s)`, 'ok'); recargar('arch');
    } catch (err) { errorToast(err); btn.disabled = false; }
  };
  if (params.sesion) formSesion(p, null, Number(params.sesion), () => recargar('ses'));
}

function imprimirEstado(p, cargos, pagos, tc, tp) {
  const filas = [...cargos.map(c => ({ f: c.fecha, d: c.descripcion, c: c.total, p: 0 })), ...pagos.map(x => ({ f: x.fecha, d: `Pago recibo N° ${x.nro_recibo} (${x.metodo || ''})`, c: 0, p: x.monto }))]
    .sort((a, b) => a.f.localeCompare(b.f));
  let s = 0;
  imprimir('Estado de cuenta', `<h2>Estado de cuenta</h2><p><b>${esc(nombrePac(p))}</b> · ${esc(p.codigo)} · ${esc(p.tipo_doc || 'CI')} ${esc(p.ci || '')}<br>Fecha: ${fecha(hoy())}</p>
    <table><tr><th>Fecha</th><th>Detalle</th><th class="r">Cargo</th><th class="r">Pago</th><th class="r">Saldo</th></tr>
    ${filas.map(x => { s += Number(x.c) - Number(x.p); return `<tr><td>${fecha(x.f)}</td><td>${esc(x.d)}</td><td class="r">${x.c ? bs(x.c) : ''}</td><td class="r">${x.p ? bs(x.p) : ''}</td><td class="r">${bs(s)}</td></tr>`; }).join('')}
    <tr><th colspan="2">Totales</th><th class="r">${bs(tc)}</th><th class="r">${bs(tp)}</th><th class="r">${bs(tc - tp)}</th></tr></table>`, S.clinica);
}

// ===================================================================== FICHA
export function formFicha(p, f = null, despues) {
  const u = S.perfil;
  const v = f ? { ...f.datos, fecha: f.fecha, profesional_id: f.profesional_id, visible_medico: f.visible_medico !== false }
    : { fecha: hoy(), profesional_id: u.profesional_id || S.cat.profesionales[0]?.id, lugar: 'Consultorio', visible_medico: true };
  abrirForm({
    titulo: `Ficha de evaluación · ${nombrePac(p)}`, secciones: D.FICHA, valores: v, op: opciones(), ancho: true,
    antes: p.medico_id ? `<div class="alerta info">${icon('stethoscope', 'sm')} Paciente derivado por ${esc(S.cat.M[p.medico_id]?.nombre || '')}. Si marca "El médico puede ver el avance", verá el diagnóstico, las sesiones y la evolución (no los datos de pago).</div>` : '',
    async onGuardar(x) {
      const fila = { paciente_id: p.id, fecha: x.fecha, profesional_id: x.profesional_id, motivo: x.motivo, diagnostico_fisio: x.diagnostico_fisio,
        datos: x, visible_medico: !!x.visible_medico };
      if (f) { await api.update('fichas', f.id, { ...fila, modificado: new Date().toISOString() }); log(`Editó ficha ${f.id} de ${p.codigo}`); }
      else { await api.insert('fichas', { ...fila, estado: 'En tratamiento' }); log(`Creó ficha de ${p.codigo}`); }
      toast('Ficha guardada', 'ok'); despues?.();
    },
  });
}
function formAlta(f, sesiones, despues) {
  if (f.estado === 'Alta') {
    confirmar('¿Reabrir este tratamiento?').then(async ok => { if (ok) { await api.update('fichas', f.id, { estado: 'En tratamiento', alta: null }); log(`Reabrió ficha ${f.id}`); despues?.(); } });
    return;
  }
  abrirForm({
    titulo: 'Alta del tratamiento', secciones: D.ALTA, valores: { alta_fecha: hoy(), alta_motivo: 'Objetivos cumplidos', sesiones_realizadas: sesiones.filter(s => s.ficha_id === f.id).length },
    async onGuardar(x) { await api.update('fichas', f.id, { estado: 'Alta', alta: x }); log(`Dio de alta ficha ${f.id}`); toast('Paciente dado de alta en este tratamiento', 'ok'); despues?.(); },
  });
}
function verFicha(f, p, sesiones) {
  const d = f.datos || {}; const sec = D.FICHA;
  const cuerpo = sec.map(([t, cs]) => {
    const filas = cs.map(c => { let v = d[c.n]; if (c.n === 'profesional_id') v = S.cat.P[v]?.nombre; if (Array.isArray(v)) v = v.join(', '); if (typeof v === 'boolean') v = v ? 'Sí' : 'No'; if (c.t === 'date') v = fecha(v);
      return v !== undefined && v !== null && v !== '' ? `<tr><th style="width:34%">${esc(c.l)}</th><td>${esc(v)}</td></tr>` : ''; }).join('');
    return filas ? `<h2>${esc(t)}</h2><table>${filas}</table>` : '';
  }).join('');
  const ses = sesiones.filter(s => s.ficha_id === f.id).reverse();
  const html = `<h2 style="margin-top:0">Ficha de evaluación fisioterapéutica</h2><p><b>${esc(nombrePac(p))}</b> · ${esc(p.codigo)} · ${esc(p.tipo_doc || 'CI')} ${esc(p.ci || '')} · ${esc(edad(p.fecha_nac))}</p>${cuerpo}
    ${ses.length ? `<h2>Evolución (${ses.length} sesiones)</h2><table><tr><th>N°</th><th>Fecha</th><th>EVA</th><th>Técnicas</th><th>Evolución</th></tr>${ses.map(s => `<tr><td>${esc(s.numero || '')}</td><td>${fecha(s.fecha)}</td><td>${esc(s.eva_antes ?? '')}→${esc(s.eva_despues ?? '')}</td><td>${esc((s.datos?.tecnicas || []).join(', '))}</td><td>${esc(s.datos?.evolucion || '')}</td></tr>`).join('')}</table>` : ''}
    ${f.alta ? `<h2>Alta</h2><table>${Object.entries({ Fecha: fecha(f.alta.alta_fecha), Motivo: f.alta.alta_motivo, 'EVA final': f.alta.eva_final, Resultado: f.alta.estado_final, Recomendaciones: f.alta.recomendaciones }).filter(x => x[1] != null && x[1] !== '').map(([k, v]) => `<tr><th>${k}</th><td>${esc(v)}</td></tr>`).join('')}</table>` : ''}
    <div class="firma"><div>${esc(S.cat.P[f.profesional_id]?.nombre || 'Profesional')}<br><small>${esc(S.cat.P[f.profesional_id]?.matricula ? 'Mat. ' + S.cat.P[f.profesional_id].matricula : '')}</small></div><div>Firma del paciente</div></div>`;
  const pn = panel({ titulo: 'Ficha de evaluación', ancho: true, cuerpo: `<div class="doc">${html}</div>`, pie: `<button class="btn" data-imp>${icon('printer', 'sm')} Imprimir / PDF</button>` });
  $('[data-imp]', pn.el).onclick = () => imprimir('Ficha ' + nombrePac(p), html, S.clinica);
}

// ===================================================================== SESIÓN
export async function formSesion(p, s = null, citaId = null, despues) {
  const fichas = await seguro(api.list('fichas', { eq: { paciente_id: p.id }, order: 'fecha.desc' }));
  const todas = await seguro(api.list('sesiones', { eq: { paciente_id: p.id } }));
  const cita = citaId ? await api.get('citas', citaId) : null;
  const activa = fichas.find(f => f.estado !== 'Alta');
  const serv = S.cat.servicios.find(x => /sesi/i.test(x.nombre) && x.activo !== false);
  const v = s ? { ...s.datos, fecha: s.fecha, hora: s.hora, profesional_id: s.profesional_id, ficha_id: s.ficha_id, numero: s.numero, eva_antes: s.eva_antes, eva_despues: s.eva_despues, nota_paciente: s.nota_paciente }
    : { fecha: cita?.fecha || hoy(), hora: cita?.hora || new Date().toTimeString().slice(0, 5), profesional_id: cita?.profesional_id || S.perfil.profesional_id || S.cat.profesionales[0]?.id,
      ficha_id: activa?.id, numero: todas.filter(x => !activa || x.ficha_id === activa.id).length + 1, cobro_servicio_id: cita?.servicio_id || serv?.id, cobro_metodo: 'Efectivo',
      tecnicas: activa?.datos?.plan_tecnicas || [] };
  const secs = s ? D.SESION : [...D.SESION, ...(puede('caja') || puede('cuentas') ? D.COBRO : [])];
  const op = opciones({ fichas: fichas.map(f => [f.id, `${fecha(f.fecha)} · ${(f.diagnostico_fisio || f.motivo || '').slice(0, 50)}`]) });
  abrirForm({
    titulo: `Sesión · ${nombrePac(p)}`, secciones: secs, valores: v, op, ancho: true,
    antes: !fichas.length ? `<div class="alerta warn">${icon('alert', 'sm')} Este paciente aún no tiene ficha de evaluación. Puede registrar la sesión igual.</div>` : '',
    async onGuardar(x) {
      const datos = Object.fromEntries(Object.entries(x).filter(([k]) => !k.startsWith('cobro_') && !['fecha', 'hora', 'profesional_id', 'ficha_id', 'numero', 'eva_antes', 'eva_despues', 'nota_paciente'].includes(k)));
      const fila = { paciente_id: p.id, ficha_id: x.ficha_id, fecha: x.fecha, hora: x.hora, profesional_id: x.profesional_id, numero: x.numero,
        eva_antes: x.eva_antes, eva_despues: x.eva_despues, nota_paciente: x.nota_paciente, datos };
      if (s) { await api.update('sesiones', s.id, fila); log(`Editó sesión ${s.id} de ${p.codigo}`); }
      else {
        const nueva = await api.insert('sesiones', { ...fila, cita_id: citaId });
        log(`Registró sesión ${nueva.id} de ${p.codigo}`);
        if (citaId) await api.update('citas', citaId, { estado: 'Atendida' });
        const sv = S.cat.SV[x.cobro_servicio_id];
        const precio = x.cobro_precio ?? sv?.precio;
        if (sv && precio) await api.insert('cargos', { paciente_id: p.id, fecha: x.fecha, servicio_id: sv.id, descripcion: `${sv.nombre}${x.numero ? ' N° ' + x.numero : ''}`, cantidad: 1, precio, descuento: 0, total: precio, profesional_id: x.profesional_id, sesion_id: nueva.id });
        if (x.cobro_pagado) await api.insert('pagos', { paciente_id: p.id, fecha: x.fecha, categoria: 'Consulta / sesión', concepto: `${sv?.nombre || 'Sesión de fisioterapia'}${x.numero ? ' N° ' + x.numero : ''}`,
          monto: x.cobro_pagado, metodo: x.cobro_metodo || 'Efectivo', moneda: 'BOB', profesional_id: x.profesional_id, usuario: S.perfil.usuario });
        if (p.medico_id) toast('El médico derivante fue notificado de la sesión', 'ok');
      }
      toast('Sesión guardada', 'ok'); despues?.();
    },
  });
}

// ===================================================================== AGENDA
const HORARIO = { 1: ['08:30', '09:30', '10:30', '11:00', '15:00', '16:00', '17:00', '18:00', '19:00', '20:00'], 6: ['08:00', '09:00', '10:00', '11:00', '12:00', '13:00'] };
const turnos = f => { const d = new Date(f + 'T12:00:00').getDay(); return d === 0 ? [] : d === 6 ? HORARIO[6] : HORARIO[1]; };

export async function agenda(el, _, params) {
  await cargarCatalogos();
  const f = params.fecha || hoy(); const prof = params.prof || '';
  const d = new Date(f + 'T12:00:00'); const lunes = sumarDias(f, -((d.getDay() + 6) % 7));
  const dom = sumarDias(lunes, 6);
  const [semana, cierres] = await Promise.all([api.list('citas', { gte: { fecha: lunes }, lte: { fecha: dom }, order: 'fecha,hora' }), seguro(api.list('cierres', { order: 'fecha' }))]);
  const delDia = semana.filter(c => c.fecha === f && (!prof || String(c.profesional_id) === prof));
  const cerrado = cierres.find(c => f >= c.fecha && f <= (c.hasta || c.fecha));
  const vista = params.v || (innerWidth > 1100 ? 'semana' : 'dia');
  const nom = c => c.paciente_id ? nombrePac(S.cat.PA[c.paciente_id]) || c.paciente_nombre : c.paciente_nombre;
  const q = (o) => '#/agenda?' + new URLSearchParams({ fecha: f, prof, v: vista, ...o });
  const tarjeta = c => {
    const pr = S.cat.P[c.profesional_id]; const pac = S.cat.PA[c.paciente_id];
    return `<article class="cita card est-${norm(c.estado).replace(/\s/g, '')}" style="--pc:${esc(pr?.color || '#23939e')}">
      <div class="cita-h"><b class="cita-hora">${hora(c.hora)}</b>${estadoChip(c.estado)}${c.lugar && c.lugar !== 'Consultorio' ? `<span class="chip warn">${icon(c.lugar === 'Domicilio' ? 'home2' : 'hospital', 'sm')} ${esc(c.lugar)}</span>` : ''}</div>
      <div class="cita-p">${c.paciente_id ? `<a href="#/paciente/${c.paciente_id}"><b>${esc(nom(c))}</b></a>` : `<b>${esc(nom(c) || 'Sin nombre')}</b> <span class="chip">Nuevo</span>`}
        ${pac?.medico_id ? `<span class="chip brand" title="Derivado">${icon('stethoscope', 'sm')}</span>` : ''}${ext(pac) ? `<span class="chip info">${icon('globe', 'sm')}</span>` : ''}</div>
      <small class="muted">${esc(c.motivo || S.cat.SV[c.servicio_id]?.nombre || '')} · ${esc(pr?.nombre || '')}${c.direccion ? ' · ' + esc(c.direccion) : ''}</small>
      <div class="cita-acc">
        ${['Programada'].includes(c.estado) ? `<button class="btn soft sm" data-est="Confirmada" data-id="${c.id}">${icon('check', 'sm')} Confirmar</button>` : ''}
        ${['Programada', 'Confirmada'].includes(c.estado) && puede('clinico') && c.paciente_id ? `<button class="btn sm" data-atender="${c.id}">${icon('activity', 'sm')} Atender</button>` : ''}
        ${!c.paciente_id && puede('pacientes') ? `<a class="btn soft sm" href="#/pacientes?nuevo=1&nombre=${encodeURIComponent(c.paciente_nombre || '')}&tel=${encodeURIComponent(c.telefono || '')}&cita=${c.id}">${icon('userPlus', 'sm')} Registrar</a>` : ''}
        ${(c.telefono || pac?.telefono) && ['Programada', 'Confirmada'].includes(c.estado) ? `<a class="btn wa sm" target="_blank" rel="noopener" title="Recordatorio por WhatsApp" href="${wa(c.telefono || pac.telefono, `Hola ${(nom(c) || '').split(' ')[0]}, le recordamos su cita en Fisiomet el ${fechaLarga(c.fecha)} a las ${hora(c.hora)}. ${S.clinica.maps || ''}`)}">${icon('whatsapp', 'sm')}</a>` : ''}
        <button class="btn ghost sm" data-menu="${c.id}" aria-label="Más opciones">${icon('more', 'sm')}</button>
      </div></article>`;
  };
  const libres = turnos(f).filter(t => !delDia.some(c => hora(c.hora) === t && c.estado !== 'Cancelada'));
  el.innerHTML = `<div class="page-head"><div><h2>Agenda</h2><p class="muted">${esc(fechaLarga(f))}${f === hoy() ? ' · hoy' : ''}</p></div>
    <div class="acciones"><div class="seg"><a class="${vista === 'dia' ? 'on' : ''}" href="${q({ v: 'dia' })}">Día</a><a class="${vista === 'semana' ? 'on' : ''}" href="${q({ v: 'semana' })}">Semana</a></div>
    <button class="btn ghost sm" data-cierre>${icon('ban', 'sm')} Día sin atención</button><button class="btn" data-nueva>${icon('plus', 'sm')} Nueva cita</button></div></div>
    <div class="semana">
      <a class="btn icon ghost" href="${q({ fecha: sumarDias(f, vista === 'semana' ? -7 : -1) })}" aria-label="Anterior">${icon('chevronLeft')}</a>
      ${Array.from({ length: 6 }, (_, i) => { const x = sumarDias(lunes, i); const n = semana.filter(c => c.fecha === x && c.estado !== 'Cancelada').length;
        const cz = cierres.some(c => x >= c.fecha && x <= (c.hasta || c.fecha));
        return `<a href="${q({ fecha: x })}" class="dia ${x === f ? 'on' : ''} ${x === hoy() ? 'hoy' : ''} ${cz ? 'cerrado' : ''}"><small>${diaCorto(x)}</small><b>${Number(x.slice(8))}</b><i>${cz ? 'cerrado' : n ? n + ' citas' : '—'}</i></a>`; }).join('')}
      <a class="btn icon ghost" href="${q({ fecha: sumarDias(f, vista === 'semana' ? 7 : 1) })}" aria-label="Siguiente">${icon('chevronRight')}</a>
      <input type="date" class="input fecha-salto" value="${f}" aria-label="Ir a fecha">
    </div>
    <div class="chips filtro-prof"><a class="chip ${!prof ? 'brand' : ''}" href="${q({ prof: '' })}">Todos</a>${S.cat.profesionales.filter(p => p.activo !== false).map(p => `<a class="chip ${prof == p.id ? 'brand' : ''}" href="${q({ prof: p.id })}"><i class="dot" style="background:${esc(p.color || '#23939e')}"></i>${esc(p.nombre)}</a>`).join('')}</div>
    ${cerrado ? `<div class="alerta warn">${icon('ban', 'sm')} <b>Sin atención:</b> ${esc(cerrado.motivo || '')}</div>` : ''}
    <div id="agenda-cuerpo"></div>`;
  const cuerpo = $('#agenda-cuerpo', el);
  if (vista === 'semana') {
    cuerpo.innerHTML = `<div class="sem-grid">${Array.from({ length: 6 }, (_, i) => { const x = sumarDias(lunes, i);
      const cs = semana.filter(c => c.fecha === x && (!prof || String(c.profesional_id) === prof));
      return `<section class="sem-col ${x === hoy() ? 'hoy' : ''}"><h4><a href="${q({ fecha: x, v: 'dia' })}">${diaCorto(x)} ${Number(x.slice(8))}</a></h4>${cs.map(tarjeta).join('') || '<p class="muted small center">Libre</p>'}</section>`; }).join('')}</div>`;
  } else {
    cuerpo.innerHTML = `<div class="dia-lista">${[...delDia.map(c => ({ h: hora(c.hora), html: tarjeta(c) })),
      ...(cerrado ? [] : libres.map(t => ({ h: t, html: `<button class="libre" data-libre="${t}">${icon('plus', 'sm')} <b>${t}</b> Horario libre</button>` })))]
      .sort((a, b) => a.h.localeCompare(b.h)).map(x => x.html).join('') || vacio(new Date(f + 'T12:00').getDay() === 0 ? 'Domingo: consultorio cerrado' : 'Sin citas', 'calendar')}</div>`;
  }
  $('.fecha-salto', el).onchange = e => { location.hash = q({ fecha: e.target.value }); };
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    const recargar = () => agenda(el, _, params);
    try {
      if (b.dataset.nueva !== undefined) formCita({ fecha: f, profesional_id: prof || undefined }, recargar);
      else if (b.dataset.libre) formCita({ fecha: f, hora: b.dataset.libre, profesional_id: prof || undefined }, recargar);
      else if (b.dataset.cierre !== undefined) { const { formCierre } = await import('./v-admin.js'); formCierre({ fecha: f }, recargar); }
      else if (b.dataset.est) { await api.update('citas', b.dataset.id, { estado: b.dataset.est }); toast('Cita ' + b.dataset.est.toLowerCase(), 'ok'); recargar(); }
      else if (b.dataset.atender) { const c = semana.find(x => x.id == b.dataset.atender); formSesion(S.cat.PA[c.paciente_id] || await api.get('pacientes', c.paciente_id), null, c.id, recargar); }
      else if (b.dataset.menu) {
        const c = semana.find(x => x.id == b.dataset.menu);
        const pn = panel({ titulo: `${hora(c.hora)} · ${nom(c) || ''}`, centro: true, cuerpo: `<div class="menu-lista">
          <button data-x="editar">${icon('edit')} Editar / reprogramar</button>
          ${D.ESTADOS_CITA.filter(s => s !== c.estado).map(s => `<button data-x="est" data-v="${s}">${icon({ Programada: 'calendar', Confirmada: 'check', Atendida: 'activity', 'No asistió': 'ban', Cancelada: 'x' }[s])} Marcar como "${s}"</button>`).join('')}
          <button data-x="borrar" class="t-bad">${icon('trash')} Eliminar cita</button></div>` });
        pn.el.addEventListener('click', async ev => {
          const x = ev.target.closest('[data-x]'); if (!x) return;
          try {
            if (x.dataset.x === 'editar') { pn.cerrar(); formCita(c, recargar); }
            else if (x.dataset.x === 'est') { await api.update('citas', c.id, { estado: x.dataset.v }); pn.cerrar(); toast('Estado actualizado' + (x.dataset.v === 'No asistió' && S.cat.PA[c.paciente_id]?.medico_id ? '. Se avisó al médico derivante.' : ''), 'ok'); recargar(); }
            else if (x.dataset.x === 'borrar') { pn.cerrar(); if (await confirmar('¿Eliminar esta cita?', { peligro: true, ok: 'Eliminar' })) { await api.remove('citas', c.id); log(`Eliminó cita ${c.id}`); recargar(); } }
          } catch (err) { errorToast(err); }
        });
      }
    } catch (err) { errorToast(err); }
  };
}

export async function formCita(c = {}, despues) {
  await cargarCatalogos();
  const v = { duracion: 60, lugar: 'Consultorio', estado: 'Programada', fecha: hoy(), profesional_id: S.perfil.profesional_id || S.cat.profesionales[0]?.id, servicio_id: S.cat.servicios.find(s => /sesi/i.test(s.nombre))?.id,
    ...Object.fromEntries(Object.entries(c).filter(([, x]) => x !== undefined && x !== '')) };
  abrirForm({
    titulo: c.id ? 'Editar cita' : 'Nueva cita', secciones: D.CITA, valores: v, op: opciones(),
    alMontar(form) {
      form.addEventListener('paciente', e => {
        const p = S.cat.PA[e.detail]; if (!p) return;
        form.paciente_nombre.value = nombrePac(p); if (!form.telefono.value) form.telefono.value = p.telefono || '';
      });
    },
    async onGuardar(x) {
      if (!x.paciente_id && !x.paciente_nombre) throw new Error('Indique un paciente registrado o el nombre del paciente nuevo');
      if (x.paciente_id && !x.paciente_nombre) x.paciente_nombre = nombrePac(S.cat.PA[x.paciente_id]);
      const cierres = await seguro(api.list('cierres'));
      const cz = cierres.find(z => x.fecha >= z.fecha && x.fecha <= (z.hasta || z.fecha));
      if (cz && !(await confirmar(`Ese día está marcado sin atención (${cz.motivo}). ¿Agendar de todas formas?`))) return false;
      if (x.estado !== 'Cancelada') {
        const otras = await api.list('citas', { eq: { fecha: x.fecha, profesional_id: x.profesional_id } });
        const m = t => { const [h, mm] = hora(t).split(':').map(Number); return h * 60 + mm; };
        const ini = m(x.hora), fin = ini + (x.duracion || 60);
        const choque = otras.find(o => o.id !== c.id && !['Cancelada', 'No asistió'].includes(o.estado) && ini < m(o.hora) + (o.duracion || 60) && m(o.hora) < fin);
        if (choque && !(await confirmar(`Choque de horario con ${choque.paciente_nombre || 'otra cita'} a las ${hora(choque.hora)}. ¿Guardar de todas formas?`))) return false;
      }
      if (c.id) { await api.update('citas', c.id, x); log(`Editó cita ${c.id}`); }
      else { const r = await api.insert('citas', { ...x, origen: c.origen || 'manual' }); log(`Agendó cita ${r.id} para ${x.paciente_nombre}`); }
      toast(x.paciente_id ? 'Cita guardada. El paciente recibe el aviso en su app.' : 'Cita guardada', 'ok');
      despues?.();
    },
  });
}
export { isoDe };
