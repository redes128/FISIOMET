// Finanzas: caja, gastos, cuentas por cobrar, médicos aliados, comisiones y reportes
import { api } from './db.js';
import { icon } from './icons.js';
import * as D from './defs.js';
import { S, cargarCatalogos, puede, opciones, nombrePac, log, ir } from './ctx.js';
import { esc, $, $$, bs, bs0, fecha, hoy, sumarDias, toast, errorToast, panel, confirmar, abrirForm, tabla, vacio, avatar, barras, mesNombre,
  wa, csv, imprimir, norm, progreso, lineaEVA } from './ui.js';

const seguro = p => p.catch(() => []);
const suma = (a, k) => a.reduce((s, x) => s + (Number(x[k]) || 0), 0);
const mesActual = () => hoy().slice(0, 7);
const finMes = ym => { const [y, m] = ym.split('-').map(Number); return `${ym}-${String(new Date(y, m, 0).getDate()).padStart(2, '0')}`; };
export const saldoPaciente = (cargos, pagos) => suma(cargos, 'total') - suma(pagos, 'monto');

// ===================================================================== formularios
export async function formPago(v = {}, despues) {
  await cargarCatalogos();
  const tc = Number(S.clinica.tipo_cambio_usd) || 6.96;
  abrirForm({
    titulo: v.id ? 'Editar ingreso' : 'Registrar pago', secciones: D.PAGO, op: opciones(),
    valores: { fecha: hoy(), categoria: 'Consulta / sesión', metodo: 'Efectivo', moneda: 'BOB', concepto: 'Pago de sesiones de fisioterapia', profesional_id: S.perfil.profesional_id, ...v },
    antes: `<div class="alerta info small">${icon('dollar', 'sm')} Si el paciente paga en dólares u otra moneda, elija la moneda y el monto: el sistema calcula los bolivianos (1 USD = Bs ${tc}).</div>`,
    alMontar(form) {
      const conv = () => { if (form.moneda.value === 'USD' && form.monto_moneda.value) form.monto.value = (Number(form.monto_moneda.value) * tc).toFixed(2); };
      form.moneda.addEventListener('change', conv); form.monto_moneda.addEventListener('input', conv);
    },
    async onGuardar(x) {
      if (x.moneda === 'BOB') x.monto_moneda = null;
      let r;
      if (v.id) { r = await api.update('pagos', v.id, x); log(`Editó ingreso ${v.id}`); }
      else { r = await api.insert('pagos', { ...x, usuario: S.perfil.usuario }); log(`Registró ingreso recibo ${r.nro_recibo} por ${x.monto}`); }
      const p = x.paciente_id ? S.cat.PA[x.paciente_id] : null;
      toast(`Pago registrado · Recibo N° ${r.nro_recibo}${r.comision_monto ? ` · comisión al médico ${bs(r.comision_monto)}` : ''}`, 'ok');
      const pn = panel({ titulo: 'Pago registrado', centro: true, cuerpo: `<div class="exito">${icon('check', 'xl')}<h3>${bs(x.monto)}</h3><p>Recibo N° ${esc(r.nro_recibo)}${p ? ' · ' + esc(nombrePac(p)) : ''}</p></div>`,
        pie: `${p?.telefono ? `<a class="btn wa" target="_blank" rel="noopener" href="${wa(p.telefono, `Hola ${p.nombres}, confirmamos su pago de ${bs(x.monto)} (recibo N° ${r.nro_recibo}). ¡Gracias por confiar en Fisiomet!`)}">${icon('whatsapp', 'sm')} Enviar por WhatsApp</a>` : ''}
          <button class="btn" data-imp>${icon('printer', 'sm')} Imprimir recibo</button>` });
      $('[data-imp]', pn.el).onclick = () => imprimirRecibo(r, p);
      despues?.();
    },
  });
}
export function imprimirRecibo(r, p) {
  const tc = r.moneda && r.moneda !== 'BOB' ? ` (recibido: ${esc(r.moneda)} ${esc(r.monto_moneda || '')})` : '';
  imprimir(`Recibo ${r.nro_recibo}`, `<h2 style="text-align:right">RECIBO N° ${esc(r.nro_recibo)}</h2>
    <table><tr><th style="width:30%">Fecha</th><td>${fecha(r.fecha)}</td></tr><tr><th>Recibí de</th><td>${esc(p ? nombrePac(p) + ' · ' + (p.tipo_doc || 'CI') + ' ' + (p.ci || '') : '—')}</td></tr>
    <tr><th>Concepto</th><td>${esc(r.concepto || '')}</td></tr><tr><th>Método</th><td>${esc(r.metodo || '')}${tc}</td></tr>
    <tr><th>Monto</th><td><b style="font-size:18px">${bs(r.monto)}</b></td></tr></table>
    <div class="firma"><div>Recibí conforme<br><small>${esc(S.perfil?.nombre || '')}</small></div><div>Entregué conforme</div></div>`, S.clinica);
}
export async function formCargo(pid, c = null, despues) {
  await cargarCatalogos();
  abrirForm({
    titulo: c ? 'Editar cargo' : 'Agregar cargo / servicio', secciones: D.CARGO, op: opciones(),
    valores: c || { fecha: hoy(), cantidad: 1, profesional_id: S.perfil.profesional_id },
    pieExtra: c && puede('cuentas') ? `<button type="button" class="btn danger" data-borrar>${icon('trash', 'sm')} Eliminar</button>` : '',
    alMontar(form, p) {
      form.servicio_id.addEventListener('change', () => { const s = S.cat.SV[form.servicio_id.value]; if (s) { form.precio.value = s.precio; if (!form.descripcion.value) form.descripcion.value = s.nombre; } });
      const b = $('[data-borrar]', p.el);
      if (b) b.onclick = async () => { if (await confirmar('¿Eliminar este cargo?', { peligro: true, ok: 'Eliminar' })) { await api.remove('cargos', c.id); log(`Eliminó cargo ${c.id}`); p.cerrar(); despues?.(); } };
    },
    async onGuardar(x) {
      const total = Math.round(((x.cantidad || 1) * (x.precio || 0) - (x.descuento || 0)) * 100) / 100;
      if (!x.descripcion && x.servicio_id) x.descripcion = S.cat.SV[x.servicio_id]?.nombre;
      const fila = { ...x, cantidad: x.cantidad || 1, descuento: x.descuento || 0, total, paciente_id: pid };
      if (c) await api.update('cargos', c.id, fila); else await api.insert('cargos', fila);
      toast('Cargo guardado', 'ok'); despues?.();
    },
  });
}
function formEgreso(e = null, despues) {
  abrirForm({
    titulo: e ? 'Editar gasto' : 'Registrar gasto', secciones: D.EGRESO, valores: e || { fecha: hoy(), metodo: 'Efectivo' },
    pieExtra: e ? `<button type="button" class="btn danger" data-borrar>${icon('trash', 'sm')}</button>` : '',
    alMontar(form, p) { const b = $('[data-borrar]', p.el); if (b) b.onclick = async () => { if (await confirmar('¿Eliminar este gasto?', { peligro: true, ok: 'Eliminar' })) { await api.remove('egresos', e.id); log(`Eliminó egreso ${e.id}`); p.cerrar(); despues?.(); } }; },
    async onGuardar(x) {
      if (e) await api.update('egresos', e.id, x); else await api.insert('egresos', { ...x, usuario: S.perfil.usuario });
      log(`${e ? 'Editó' : 'Registró'} egreso ${x.descripcion} ${x.monto}`); toast('Gasto guardado', 'ok'); despues?.();
    },
  });
}

// filtro de periodo compartido
function periodoHTML(desde, hasta) {
  const m = mesActual();
  const atajos = [['Hoy', hoy(), hoy()], ['Este mes', m + '-01', finMes(m)], ['Mes anterior', sumarDias(m + '-01', -1).slice(0, 8) + '01', sumarDias(m + '-01', -1)], ['Este año', m.slice(0, 4) + '-01-01', m.slice(0, 4) + '-12-31']];
  return `<div class="periodo"><div class="seg">${atajos.map(([n, a, b]) => `<button data-per="${a}|${b}" class="${a === desde && b === hasta ? 'on' : ''}">${n}</button>`).join('')}</div>
    <label class="input-mini">Desde <input type="date" class="input" data-desde value="${desde}"></label><label class="input-mini">Hasta <input type="date" class="input" data-hasta value="${hasta}"></label></div>`;
}
function enlazarPeriodo(el, ruta, extra = {}) {
  const go = (d, h) => { location.hash = `#/${ruta}?` + new URLSearchParams({ ...extra, desde: d, hasta: h }); };
  $$('[data-per]', el).forEach(b => b.onclick = () => go(...b.dataset.per.split('|')));
  $('[data-desde]', el).onchange = e => go(e.target.value, $('[data-hasta]', el).value);
  $('[data-hasta]', el).onchange = e => go($('[data-desde]', el).value, e.target.value);
}

// ===================================================================== CAJA
export async function caja(el, _, params) {
  await cargarCatalogos();
  const desde = params.desde || mesActual() + '-01', hasta = params.hasta || finMes(mesActual());
  const [pagos, egresos] = await Promise.all([api.list('pagos', { gte: { fecha: desde }, lte: { fecha: hasta }, order: 'fecha.desc,nro_recibo.desc' }),
    puede('egresos') ? seguro(api.list('egresos', { gte: { fecha: desde }, lte: { fecha: hasta } })) : []]);
  const ti = suma(pagos, 'monto'), te = suma(egresos, 'monto'), hoyT = suma(pagos.filter(p => p.fecha === hoy()), 'monto');
  const porMetodo = D.METODOS_PAGO.map(m => [m, suma(pagos.filter(p => p.metodo === m), 'monto')]).filter(x => x[1]);
  el.innerHTML = `<div class="page-head"><div><h2>Caja e ingresos</h2><p class="muted">${fecha(desde)} – ${fecha(hasta)}</p></div>
    <div class="acciones"><button class="btn ghost sm" data-csv>${icon('download', 'sm')} Excel (CSV)</button><button class="btn accent" data-nuevo>${icon('plus', 'sm')} Registrar ingreso</button></div></div>
    ${periodoHTML(desde, hasta)}
    <div class="kpis"><div class="kpi good"><small>Ingresos del periodo</small><b>${bs(ti)}</b><span>${pagos.length} recibos</span></div>
      <div class="kpi"><small>Cobrado hoy</small><b>${bs(hoyT)}</b></div>
      ${puede('egresos') ? `<div class="kpi bad"><small>Gastos del periodo</small><b>${bs(te)}</b></div><div class="kpi ${ti - te >= 0 ? 'good' : 'bad'}"><small>Utilidad</small><b>${bs(ti - te)}</b></div>` : ''}</div>
    <div class="chips">${porMetodo.map(([m, v]) => `<span class="chip">${esc(m)}: <b>${bs(v)}</b></span>`).join('')}</div>
    <div class="toolbar"><div class="input-ic">${icon('search', 'sm')}<input class="input" id="q" placeholder="Buscar por paciente, concepto o N° de recibo"></div></div>
    <div id="lista"></div>`;
  const pintar = t => {
    t = norm(t);
    const rows = pagos.filter(p => !t || norm(`${p.nro_recibo} ${p.concepto} ${nombrePac(S.cat.PA[p.paciente_id])}`).includes(t));
    $('#lista', el).innerHTML = tabla([
      { t: 'Recibo', f: p => `<b>N° ${esc(p.nro_recibo)}</b>`, cls: 'nowrap' }, { t: 'Fecha', f: p => fecha(p.fecha), cls: 'nowrap' },
      { t: 'Paciente', f: p => p.paciente_id ? `<a href="#/paciente/${p.paciente_id}">${esc(nombrePac(S.cat.PA[p.paciente_id]))}</a>` : '<span class="muted">—</span>' },
      { t: 'Concepto', f: p => esc(p.concepto || '') + `<small class="block muted">${esc(p.categoria || '')}</small>` },
      { t: 'Método', f: p => esc(p.metodo || '') + (p.moneda && p.moneda !== 'BOB' ? ` <span class="chip info">${esc(p.moneda)} ${esc(p.monto_moneda || '')}</span>` : '') },
      { t: 'Monto', cls: 'num r', f: p => `<b>${bs(p.monto)}</b>${p.comision_monto ? `<small class="block muted">comisión ${bs(p.comision_monto)}</small>` : ''}` },
      { t: '', f: p => `<div class="acciones nowrap"><button class="btn ghost sm" data-recibo="${p.id}" title="Recibo">${icon('printer', 'sm')}</button><button class="btn ghost sm" data-ed="${p.id}" title="Editar">${icon('edit', 'sm')}</button></div>` },
    ], rows, { vacioTxt: 'No hay ingresos en este periodo' });
  };
  pintar('');
  $('#q', el).oninput = e => pintar(e.target.value);
  enlazarPeriodo(el, 'caja');
  const recargar = () => caja(el, _, params);
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.nuevo !== undefined) formPago({}, recargar);
    else if (b.dataset.recibo) { const p = pagos.find(x => x.id == b.dataset.recibo); imprimirRecibo(p, S.cat.PA[p.paciente_id]); }
    else if (b.dataset.ed) {
      const p = pagos.find(x => x.id == b.dataset.ed);
      formPago(p, recargar);
    } else if (b.dataset.csv !== undefined) csv(`ingresos_${desde}_${hasta}`, [['Recibo', 'nro_recibo'], ['Fecha', 'fecha'], ['Paciente', p => nombrePac(S.cat.PA[p.paciente_id])], ['Categoría', 'categoria'],
      ['Concepto', 'concepto'], ['Método', 'metodo'], ['Moneda', 'moneda'], ['Monto moneda', 'monto_moneda'], ['Monto Bs', 'monto'], ['Comisión médico', 'comision_monto'], ['Usuario', 'usuario']], pagos);
  };
}

// ===================================================================== GASTOS
export async function gastos(el, _, params) {
  const desde = params.desde || mesActual() + '-01', hasta = params.hasta || finMes(mesActual());
  const eg = await api.list('egresos', { gte: { fecha: desde }, lte: { fecha: hasta }, order: 'fecha.desc,id.desc' });
  const porCat = D.CATEGORIAS_EGRESO.map(c => [c, suma(eg.filter(e => e.categoria === c), 'monto')]).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  const total = suma(eg, 'monto');
  el.innerHTML = `<div class="page-head"><div><h2>Gastos</h2><p class="muted">${fecha(desde)} – ${fecha(hasta)}</p></div>
    <div class="acciones"><button class="btn ghost sm" data-csv>${icon('download', 'sm')} Excel (CSV)</button><button class="btn" data-nuevo>${icon('plus', 'sm')} Registrar gasto</button></div></div>
    ${periodoHTML(desde, hasta)}
    <div class="grid2"><div class="card pad"><h3>Total del periodo</h3><p class="cifra">${bs(total)}</p>
      ${porCat.map(([c, v]) => `<div class="barra-h"><span>${esc(c)}</span><b>${bs(v)}</b>${progreso(v, total, 'var(--brand)')}</div>`).join('') || '<p class="muted">Sin gastos</p>'}</div>
    <div>${tabla([{ t: 'Fecha', f: e => fecha(e.fecha), cls: 'nowrap' }, { t: 'Detalle', f: e => `<b>${esc(e.descripcion)}</b><small class="block muted">${esc(e.categoria || '')}${e.proveedor ? ' · ' + esc(e.proveedor) : ''}</small>` },
      { t: 'Monto', cls: 'num r', f: e => bs(e.monto) }, { t: '', f: e => `<button class="btn ghost sm" data-ed="${e.id}">${icon('edit', 'sm')}</button>` }], eg, { vacioTxt: 'Sin gastos en este periodo' })}</div></div>`;
  enlazarPeriodo(el, 'gastos');
  const recargar = () => gastos(el, _, params);
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.nuevo !== undefined) formEgreso(null, recargar);
    else if (b.dataset.ed) formEgreso(eg.find(x => x.id == b.dataset.ed), recargar);
    else if (b.dataset.csv !== undefined) csv(`gastos_${desde}_${hasta}`, [['Fecha', 'fecha'], ['Categoría', 'categoria'], ['Descripción', 'descripcion'], ['Proveedor', 'proveedor'], ['Método', 'metodo'], ['Comprobante', 'comprobante'], ['Monto Bs', 'monto']], eg);
  };
}

// ===================================================================== CUENTAS POR COBRAR
export async function cuentas(el) {
  await cargarCatalogos(true);
  const [cargos, pagos] = await Promise.all([api.list('cargos'), api.list('pagos')]);
  const s = {};
  cargos.forEach(c => { s[c.paciente_id] ||= { c: 0, pg: 0, u: '' }; s[c.paciente_id].c += Number(c.total || 0); if (c.fecha > s[c.paciente_id].u) s[c.paciente_id].u = c.fecha; });
  pagos.forEach(p => { if (!p.paciente_id) return; s[p.paciente_id] ||= { c: 0, pg: 0, u: '' }; s[p.paciente_id].pg += Number(p.monto || 0); });
  const deud = Object.entries(s).map(([id, x]) => ({ pac: S.cat.PA[id], ...x, saldo: x.c - x.pg })).filter(x => x.pac && x.saldo > 0.01).sort((a, b) => b.saldo - a.saldo);
  const total = suma(deud, 'saldo');
  el.innerHTML = `<div class="page-head"><div><h2>Cuentas por cobrar</h2><p class="muted">Pacientes con saldo pendiente</p></div>
    <div class="acciones"><button class="btn ghost sm" data-csv>${icon('download', 'sm')} Excel (CSV)</button></div></div>
    <div class="kpis"><div class="kpi bad"><small>Total por cobrar</small><b>${bs(total)}</b><span>${deud.length} pacientes</span></div></div>
    ${tabla([{ t: 'Paciente', f: x => `<a class="persona" href="#/paciente/${x.pac.id}?tab=cuenta">${avatar(nombrePac(x.pac))}<div><b>${esc(nombrePac(x.pac))}</b><small>${esc(x.pac.codigo)}</small></div></a>` },
      { t: 'Servicios', cls: 'num r', f: x => bs(x.c) }, { t: 'Pagado', cls: 'num r', f: x => bs(x.pg) }, { t: 'Debe', cls: 'num r', f: x => `<b class="t-bad">${bs(x.saldo)}</b>` },
      { t: 'Último servicio', f: x => fecha(x.u), cls: 'nowrap' },
      { t: '', f: x => `<div class="acciones nowrap">${x.pac.telefono ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${wa(x.pac.telefono, `Hola ${x.pac.nombres}, le saludamos de Fisiomet. Le recordamos amablemente su saldo pendiente de ${bs(x.saldo)}. Puede pagar en efectivo, QR o transferencia. ¡Gracias!`)}">${icon('whatsapp', 'sm')} Recordar</a>` : ''}
        ${puede('caja') ? `<button class="btn accent sm" data-cobrar="${x.pac.id}" data-monto="${x.saldo.toFixed(2)}">${icon('cash', 'sm')} Cobrar</button>` : ''}</div>` }],
    deud, { vacioTxt: '¡Excelente! Ningún paciente tiene deuda.' })}`;
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.cobrar) formPago({ paciente_id: Number(b.dataset.cobrar), monto: Number(b.dataset.monto) }, () => cuentas(el));
    if (b.dataset.csv !== undefined) csv('cuentas_por_cobrar', [['Código', x => x.pac.codigo], ['Paciente', x => nombrePac(x.pac)], ['Teléfono', x => x.pac.telefono], ['Servicios', 'c'], ['Pagado', 'pg'], ['Saldo', 'saldo']], deud);
  };
}

// ===================================================================== MÉDICOS ALIADOS
async function resumenMedicos() {
  const [pagos, sesiones, liq, citas] = await Promise.all([seguro(api.list('pagos')), seguro(api.list('sesiones')), seguro(api.list('liquidaciones')), seguro(api.list('citas'))]);
  const R = {};
  for (const m of S.cat.medicos) {
    const pacs = S.cat.pacientes.filter(p => p.medico_id === m.id);
    const com = suma(pagos.filter(p => p.medico_id === m.id), 'comision_monto') + suma(sesiones.filter(s => s.medico_id === m.id), 'comision_monto');
    const pag = suma(liq.filter(l => l.medico_id === m.id), 'monto');
    const ids = new Set(pacs.map(p => p.id));
    R[m.id] = { pacs, com, pag, saldo: com - pag, ingresos: suma(pagos.filter(p => ids.has(p.paciente_id)), 'monto'),
      sesiones: sesiones.filter(s => ids.has(s.paciente_id)), faltas: citas.filter(c => ids.has(c.paciente_id) && c.estado === 'No asistió').length, liq: liq.filter(l => l.medico_id === m.id), pagos, citas };
  }
  return R;
}
export function formMedico(m = null, despues) {
  abrirForm({
    titulo: m ? 'Editar médico' : 'Nuevo médico aliado', secciones: D.MEDICO, valores: m || { comision_tipo: 'porcentaje', comision_valor: 10, activo: true },
    antes: `<div class="alerta info small">${icon('info', 'sm')} La comisión por defecto se copia a cada paciente que este médico derive; luego puede cambiarla por paciente (10 %, 20 %, 30 % o nada).</div>`,
    async onGuardar(x) {
      x.comision_valor = Number(x.comision_valor) || 0;
      const r = m ? await api.update('medicos', m.id, x) : await api.insert('medicos', x);
      log(`${m ? 'Editó' : 'Registró'} médico ${x.nombre}`); await cargarCatalogos(true); toast('Médico guardado', 'ok');
      despues ? despues() : ir('#/medico/' + r.id);
    },
  });
}
export async function medicos(el) {
  await cargarCatalogos(true);
  const R = puede('comisiones') ? await resumenMedicos() : null;
  el.innerHTML = `<div class="page-head"><div><h2>Médicos aliados</h2><p class="muted">Médicos que le derivan pacientes. Cada uno puede tener su usuario para ver el avance de sus pacientes.</p></div>
    <div class="acciones"><button class="btn" data-nuevo>${icon('plus', 'sm')} Nuevo médico</button></div></div>
    <div class="cards-grid">${S.cat.medicos.map(m => {
      const n = S.cat.pacientes.filter(p => p.medico_id === m.id).length; const r = R?.[m.id];
      return `<a class="card pad med-card ${m.activo === false ? 'inactivo' : ''}" href="#/medico/${m.id}">
        <div class="persona">${avatar(m.nombre, '#43427c')}<div><b>${esc(m.nombre)}</b><small>${esc(m.especialidad || '')}${m.centro ? ' · ' + esc(m.centro) : ''}</small></div></div>
        <div class="med-stats"><div><b>${n}</b><small>pacientes</small></div>
        <div><b>${m.comision_tipo === 'porcentaje' ? esc(m.comision_valor) + ' %' : m.comision_tipo === 'fijo_sesion' ? 'Bs ' + esc(m.comision_valor) : '—'}</b><small>${m.comision_tipo === 'fijo_sesion' ? 'por sesión' : 'comisión'}</small></div>
        ${r ? `<div><b class="${r.saldo > 0.01 ? 't-warn' : ''}">${bs0(r.saldo)}</b><small>por pagar</small></div>` : ''}</div></a>`;
    }).join('') || vacio('Aún no registró médicos aliados', 'stethoscope')}</div>`;
  el.onclick = e => { if (e.target.closest('[data-nuevo]')) formMedico(); };
}
export async function medico(el, [id]) {
  await cargarCatalogos(true);
  const m = S.cat.M[id]; if (!m) { el.innerHTML = vacio('Médico no encontrado'); return; }
  const verCom = puede('comisiones');
  const R = verCom ? (await resumenMedicos())[id] : null;
  const pacs = S.cat.pacientes.filter(p => p.medico_id === m.id);
  const [sesiones, fichas, perfiles] = await Promise.all([seguro(api.list('sesiones', { in: { paciente_id: pacs.map(p => p.id).concat([0]) } })),
    seguro(api.list('fichas', { in: { paciente_id: pacs.map(p => p.id).concat([0]) }, order: 'fecha.desc' })),
    puede('usuarios') ? seguro(api.list('perfiles', { eq: { medico_id: m.id } })) : []]);
  el.innerHTML = `<a href="#/medicos" class="migas">${icon('chevronLeft', 'sm')} Médicos aliados</a>
  <section class="ficha-head card"><div class="fh-id">${avatar(m.nombre, '#43427c')}<div><h2>${esc(m.nombre)}</h2>
    <div class="fh-meta"><span>${esc(m.especialidad || '')}</span>${m.centro ? `<span>${icon('hospital', 'sm')} ${esc(m.centro)}</span>` : ''}${m.telefono ? `<span>${icon('phone', 'sm')} ${esc(m.telefono)}</span>` : ''}
    ${perfiles.length ? `<span class="chip accent">${icon('smartphone', 'sm')} Tiene acceso: ${esc(perfiles[0].usuario)}</span>` : ''}</div></div></div>
    <div class="fh-acc">${m.telefono ? `<a class="btn wa sm" target="_blank" rel="noopener" href="${wa(m.telefono, `Estimado ${m.nombre}, le saludamos de Fisiomet.`)}">${icon('whatsapp', 'sm')} WhatsApp</a>` : ''}
      ${verCom ? `<button class="btn accent sm" data-liq>${icon('cash', 'sm')} Registrar pago de comisión</button>` : ''}
      ${puede('usuarios') ? `<button class="btn soft sm" data-acceso>${icon('key', 'sm')} ${perfiles.length ? 'Acceso' : 'Crear acceso'}</button>` : ''}
      <button class="btn ghost sm" data-editar>${icon('edit', 'sm')} Editar</button></div></section>
  <div class="kpis"><div class="kpi"><small>Pacientes derivados</small><b>${pacs.length}</b></div><div class="kpi"><small>Sesiones realizadas</small><b>${sesiones.length}</b></div>
    ${verCom ? `<div class="kpi"><small>Ingresos generados</small><b>${bs(R.ingresos)}</b></div><div class="kpi"><small>Comisión generada</small><b>${bs(R.com)}</b></div>
    <div class="kpi ${R.saldo > 0.01 ? 'bad' : 'good'}"><small>Pendiente de pagar</small><b>${bs(R.saldo)}</b><span>pagado ${bs(R.pag)}</span></div>` : ''}</div>
  <h3>Pacientes derivados</h3>
  <div class="cards-grid">${pacs.map(p => {
    const ses = sesiones.filter(s => s.paciente_id === p.id).sort((a, b) => a.fecha.localeCompare(b.fecha)); const f = fichas.find(x => x.paciente_id === p.id);
    const com = verCom ? suma(R.pagos.filter(x => x.paciente_id === p.id && x.medico_id === m.id), 'comision_monto') + suma(ses.filter(s => s.medico_id === m.id), 'comision_monto') : 0;
    return `<div class="card pad"><a class="persona" href="#/paciente/${p.id}">${avatar(nombrePac(p))}<div><b>${esc(nombrePac(p))}</b><small>${esc(f?.diagnostico_fisio || 'Sin evaluación aún')}</small></div></a>
      <div class="chips">${f ? `<span class="chip ${f.estado === 'Alta' ? 'good' : 'accent'}">${esc(f.estado)}</span>` : ''}<span class="chip">${ses.length}${f?.datos?.sesiones_indicadas ? '/' + f.datos.sesiones_indicadas : ''} sesiones</span>
        <span class="chip brand">${p.comision_tipo === 'porcentaje' ? esc(p.comision_valor) + ' %' : p.comision_tipo === 'fijo_sesion' ? 'Bs ' + esc(p.comision_valor) + '/sesión' : 'sin comisión'}</span>${verCom && com ? `<span class="chip warn">${bs(com)}</span>` : ''}</div>
      ${ses.length > 1 ? lineaEVA(ses.map(s => [s.fecha, s.eva_antes, s.eva_despues]), { alto: 110 }) : ''}</div>`;
  }).join('') || vacio('Este médico aún no derivó pacientes', 'users')}</div>
  ${verCom ? `<h3>Pagos de comisión realizados</h3>${tabla([{ t: 'Fecha', f: l => fecha(l.fecha) }, { t: 'Periodo', f: l => esc(l.periodo || '') }, { t: 'Método', f: l => esc(l.metodo || '') },
    { t: 'Nota', f: l => esc(l.nota || '') }, { t: 'Monto', cls: 'num r', f: l => bs(l.monto) }, { t: '', f: l => `<button class="btn ghost sm" data-liq-del="${l.id}">${icon('trash', 'sm')}</button>` }], R.liq, { vacioTxt: 'Sin pagos registrados' })}` : ''}`;
  const recargar = () => medico(el, [id]);
  el.onclick = async e => {
    const b = e.target.closest('button'); if (!b) return;
    try {
      if (b.dataset.editar !== undefined) formMedico(m, recargar);
      else if (b.dataset.acceso !== undefined) { const { formAccesoMedico } = await import('./v-admin.js'); formAccesoMedico(m, perfiles[0], recargar); }
      else if (b.dataset.liq !== undefined) formLiquidacion(m, R.saldo, recargar);
      else if (b.dataset.liqDel) { if (await confirmar('¿Eliminar este pago de comisión?', { peligro: true, ok: 'Eliminar' })) { await api.remove('liquidaciones', b.dataset.liqDel); log(`Eliminó liquidación ${b.dataset.liqDel}`); recargar(); } }
    } catch (err) { errorToast(err); }
  };
}
function formLiquidacion(m, saldo, despues) {
  abrirForm({
    titulo: `Pago de comisión · ${m.nombre}`, secciones: D.LIQUIDACION, valores: { fecha: hoy(), monto: saldo > 0 ? Math.round(saldo * 100) / 100 : null, metodo: 'Transferencia', periodo: new Date().toLocaleDateString('es-BO', { month: 'long', year: 'numeric' }) },
    antes: `<div class="alerta info small">Pendiente actual: <b>${bs(saldo)}</b>. Se registrará también como gasto "Comisiones a médicos".</div>`,
    async onGuardar(x) {
      await api.insert('liquidaciones', { ...x, medico_id: m.id, usuario: S.perfil.usuario });
      if (puede('egresos')) await api.insert('egresos', { fecha: x.fecha, categoria: 'Comisiones a médicos', descripcion: `Comisión ${m.nombre} ${x.periodo || ''}`.trim(), proveedor: m.nombre, monto: x.monto, metodo: x.metodo, usuario: S.perfil.usuario });
      log(`Pagó comisión ${x.monto} a ${m.nombre}`); toast('Pago de comisión registrado', 'ok'); despues?.();
    },
  });
}

// ===================================================================== COMISIONES (resumen)
export async function comisiones(el) {
  await cargarCatalogos(true);
  const R = await resumenMedicos();
  const filas = S.cat.medicos.map(m => ({ m, ...R[m.id] })).sort((a, b) => b.saldo - a.saldo);
  el.innerHTML = `<div class="page-head"><div><h2>Comisiones a médicos</h2><p class="muted">Se calculan solas: % de cada pago del paciente derivado, o monto fijo por sesión.</p></div>
    <div class="acciones"><button class="btn ghost sm" data-csv>${icon('download', 'sm')} Excel (CSV)</button></div></div>
    <div class="kpis"><div class="kpi"><small>Comisión generada</small><b>${bs(suma(filas, 'com'))}</b></div><div class="kpi good"><small>Pagado</small><b>${bs(suma(filas, 'pag'))}</b></div>
      <div class="kpi bad"><small>Pendiente</small><b>${bs(suma(filas, 'saldo'))}</b></div></div>
    ${tabla([{ t: 'Médico', f: x => `<a class="persona" href="#/medico/${x.m.id}">${avatar(x.m.nombre, '#43427c')}<div><b>${esc(x.m.nombre)}</b><small>${esc(x.m.especialidad || '')}</small></div></a>` },
      { t: 'Pacientes', cls: 'num r', f: x => x.pacs.length }, { t: 'Sesiones', cls: 'num r', f: x => x.sesiones.length }, { t: 'Ingresos generados', cls: 'num r', f: x => bs(x.ingresos) },
      { t: 'Comisión', cls: 'num r', f: x => bs(x.com) }, { t: 'Pagado', cls: 'num r', f: x => bs(x.pag) }, { t: 'Pendiente', cls: 'num r', f: x => `<b class="${x.saldo > 0.01 ? 't-bad' : ''}">${bs(x.saldo)}</b>` }],
    filas, { vacioTxt: 'Sin médicos registrados' })}`;
  el.onclick = e => { if (e.target.closest('[data-csv]')) csv('comisiones', [['Médico', x => x.m.nombre], ['Especialidad', x => x.m.especialidad], ['Pacientes', x => x.pacs.length], ['Ingresos', 'ingresos'], ['Comisión', 'com'], ['Pagado', 'pag'], ['Pendiente', 'saldo']], filas); };
}

// ===================================================================== REPORTES
export async function reportes(el, _, params) {
  await cargarCatalogos(true);
  const desde = params.desde || mesActual().slice(0, 4) + '-01-01', hasta = params.hasta || finMes(mesActual());
  const [pagos, egresos, sesiones, citas] = await Promise.all([seguro(api.list('pagos', { gte: { fecha: desde }, lte: { fecha: hasta } })),
    seguro(api.list('egresos', { gte: { fecha: desde }, lte: { fecha: hasta } })), seguro(api.list('sesiones', { gte: { fecha: desde }, lte: { fecha: hasta } })),
    seguro(api.list('citas', { gte: { fecha: desde }, lte: { fecha: hasta } }))]);
  const meses = [...new Set([...pagos, ...egresos].map(x => x.fecha.slice(0, 7)))].sort().slice(-12);
  const nuevos = S.cat.pacientes.filter(p => (p.creado || '').slice(0, 10) >= desde && (p.creado || '').slice(0, 10) <= hasta);
  const origen = {}; nuevos.forEach(p => { const k = p.referido_por || 'Sin dato'; origen[k] = (origen[k] || 0) + 1; });
  const asist = citas.filter(c => c.estado === 'Atendida').length, faltas = citas.filter(c => c.estado === 'No asistió').length;
  const porProf = S.cat.profesionales.map(p => [p.nombre, sesiones.filter(s => s.profesional_id === p.id).length, suma(pagos.filter(x => x.profesional_id === p.id), 'monto')]);
  const extr = nuevos.filter(p => p.nacionalidad && !/bolivian/i.test(p.nacionalidad));
  const ti = suma(pagos, 'monto'), te = suma(egresos, 'monto');
  el.innerHTML = `<div class="page-head"><div><h2>Reportes</h2><p class="muted">${fecha(desde)} – ${fecha(hasta)}</p></div>
    <div class="acciones"><button class="btn ghost sm" data-imp>${icon('printer', 'sm')} Imprimir / PDF</button></div></div>
    ${periodoHTML(desde, hasta)}
    <div class="kpis"><div class="kpi good"><small>Ingresos</small><b>${bs0(ti)}</b></div><div class="kpi bad"><small>Gastos</small><b>${bs0(te)}</b></div>
      <div class="kpi ${ti - te >= 0 ? 'good' : 'bad'}"><small>Utilidad</small><b>${bs0(ti - te)}</b></div><div class="kpi"><small>Sesiones</small><b>${sesiones.length}</b></div>
      <div class="kpi"><small>Pacientes nuevos</small><b>${nuevos.length}</b><span>${extr.length} extranjeros</span></div>
      <div class="kpi ${faltas / Math.max(1, asist + faltas) > .15 ? 'bad' : ''}"><small>Inasistencia</small><b>${Math.round(faltas / Math.max(1, asist + faltas) * 100)} %</b><span>${faltas} faltas</span></div></div>
    <div class="card pad"><h3>Ingresos y gastos por mes</h3>${meses.length ? barras(meses.map(m => ({ label: mesNombre(m), valores: [suma(pagos.filter(p => p.fecha.startsWith(m)), 'monto'), suma(egresos.filter(p => p.fecha.startsWith(m)), 'monto')] })),
      { series: [{ nombre: 'Ingresos', color: '#1d8893' }, { nombre: 'Gastos', color: '#43427c' }] }) : vacio('Sin datos')}</div>
    <div class="grid2">
      <div class="card pad"><h3>¿Cómo nos conocieron? (pacientes nuevos)</h3>${Object.entries(origen).sort((a, b) => b[1] - a[1]).map(([k, v]) => `<div class="barra-h"><span>${esc(k)}</span><b>${v}</b>${progreso(v, nuevos.length, 'var(--accent)')}</div>`).join('') || '<p class="muted">Sin datos</p>'}</div>
      <div class="card pad"><h3>Por profesional</h3>${tabla([{ t: 'Profesional', f: x => esc(x[0]) }, { t: 'Sesiones', cls: 'num r', f: x => x[1] }, { t: 'Ingresos', cls: 'num r', f: x => bs0(x[2]) }], porProf)}</div>
      <div class="card pad"><h3>Ingresos por categoría</h3>${D.CATEGORIAS_INGRESO.map(c => [c, suma(pagos.filter(p => p.categoria === c), 'monto')]).filter(x => x[1]).map(([k, v]) => `<div class="barra-h"><span>${esc(k)}</span><b>${bs0(v)}</b>${progreso(v, ti, 'var(--accent)')}</div>`).join('') || '<p class="muted">Sin datos</p>'}</div>
      <div class="card pad"><h3>Descargas (Excel)</h3><div class="menu-lista">
        <button data-dl="pagos">${icon('download')} Ingresos del periodo</button><button data-dl="egresos">${icon('download')} Gastos del periodo</button>
        <button data-dl="pacientes">${icon('download')} Lista completa de pacientes</button><button data-dl="sesiones">${icon('download')} Sesiones del periodo</button></div></div>
    </div>`;
  enlazarPeriodo(el, 'reportes');
  el.onclick = e => {
    const b = e.target.closest('button'); if (!b) return;
    const P = id => nombrePac(S.cat.PA[id]);
    if (b.dataset.dl === 'pagos') csv('ingresos', [['Recibo', 'nro_recibo'], ['Fecha', 'fecha'], ['Paciente', x => P(x.paciente_id)], ['Concepto', 'concepto'], ['Método', 'metodo'], ['Monto', 'monto']], pagos);
    if (b.dataset.dl === 'egresos') csv('gastos', [['Fecha', 'fecha'], ['Categoría', 'categoria'], ['Descripción', 'descripcion'], ['Monto', 'monto']], egresos);
    if (b.dataset.dl === 'sesiones') csv('sesiones', [['Fecha', 'fecha'], ['Paciente', x => P(x.paciente_id)], ['N°', 'numero'], ['EVA antes', 'eva_antes'], ['EVA después', 'eva_despues'], ['Profesional', x => S.cat.P[x.profesional_id]?.nombre]], sesiones);
    if (b.dataset.dl === 'pacientes') csv('pacientes', [['Código', 'codigo'], ['Apellidos', 'apellidos'], ['Nombres', 'nombres'], ['Documento', 'tipo_doc'], ['N°', 'ci'], ['Nacionalidad', 'nacionalidad'], ['Teléfono', 'telefono'],
      ['Correo', 'email'], ['Seguro', 'seguro'], ['Cómo nos conoció', 'referido_por'], ['Médico', x => S.cat.M[x.medico_id]?.nombre], ['Registrado', x => (x.creado || '').slice(0, 10)]], S.cat.pacientes);
    if (b.dataset.imp !== undefined) imprimir('Reporte', `<h2>Reporte ${fecha(desde)} – ${fecha(hasta)}</h2><table><tr><th>Ingresos</th><td>${bs(ti)}</td></tr><tr><th>Gastos</th><td>${bs(te)}</td></tr><tr><th>Utilidad</th><td>${bs(ti - te)}</td></tr>
      <tr><th>Sesiones</th><td>${sesiones.length}</td></tr><tr><th>Pacientes nuevos</th><td>${nuevos.length}</td></tr></table><h2>Por mes</h2><table><tr><th>Mes</th><th>Ingresos</th><th>Gastos</th></tr>
      ${meses.map(m => `<tr><td>${mesNombre(m)}</td><td>${bs(suma(pagos.filter(p => p.fecha.startsWith(m)), 'monto'))}</td><td>${bs(suma(egresos.filter(p => p.fecha.startsWith(m)), 'monto'))}</td></tr>`).join('')}</table>`, S.clinica);
  };
}
