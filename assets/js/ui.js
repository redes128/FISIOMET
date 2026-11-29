// Utilidades de interfaz compartidas
import { icon } from './icons.js';

export const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

// ------------------------------------------------------------------ formatos (Bolivia)
export const bs = v => 'Bs ' + (Number(v) || 0).toLocaleString('es-BO', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const bs0 = v => 'Bs ' + Math.round(Number(v) || 0).toLocaleString('es-BO');
export const hoy = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10); };
export const isoDe = d => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
export const sumarDias = (f, n) => { const d = new Date(f + 'T12:00:00'); d.setDate(d.getDate() + n); return isoDe(d); };
export const fecha = f => f ? String(f).slice(0, 10).split('-').reverse().join('/') : '';
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const fechaLarga = f => { if (!f) return ''; const d = new Date(String(f).slice(0, 10) + 'T12:00:00'); return `${DIAS[d.getDay()]} ${d.getDate()} de ${MESES[d.getMonth()]}`; };
export const diaCorto = f => { const d = new Date(f + 'T12:00:00'); return DIAS[d.getDay()].slice(0, 3); };
export const mesNombre = ym => { const [y, m] = ym.split('-'); return MESES[Number(m) - 1].slice(0, 3) + ' ' + y.slice(2); };
export const hora = h => h ? String(h).slice(0, 5) : '';
export const edad = f => { if (!f) return ''; const n = new Date(f), h = new Date(); let a = h.getFullYear() - n.getFullYear(); if (h < new Date(h.getFullYear(), n.getMonth(), n.getDate())) a--; return a >= 0 ? a + ' años' : ''; };
export const hace = iso => {
  const s = (Date.now() - new Date(iso)) / 1000;
  if (s < 60) return 'ahora'; if (s < 3600) return `hace ${Math.floor(s / 60)} min`; if (s < 86400) return `hace ${Math.floor(s / 3600)} h`;
  if (s < 172800) return 'ayer'; return fecha(String(iso).slice(0, 10));
};
export const iniciales = n => String(n || '?').replace(/^(Dr|Dra|Lic)\.?\s+/i, '').split(/\s+/).slice(0, 2).map(x => x[0]).join('').toUpperCase();
export const debounce = (f, ms = 250) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => f(...a), ms); }; };
export const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
export const wa = (tel, txt = '') => { let t = String(tel || '').replace(/\D/g, ''); if (t.length === 8) t = '591' + t; return `https://wa.me/${t}${txt ? '?text=' + encodeURIComponent(txt) : ''}`; };

// ------------------------------------------------------------------ toasts
export function toast(msg, tipo = '') {
  let c = $('.toasts'); if (!c) { c = document.createElement('div'); c.className = 'toasts'; c.setAttribute('role', 'status'); document.body.append(c); }
  const t = document.createElement('div'); t.className = 'toast ' + tipo;
  t.innerHTML = icon(tipo === 'error' ? 'alert' : tipo === 'ok' ? 'check' : 'info') + `<div>${esc(msg)}</div>`;
  c.append(t); setTimeout(() => t.remove(), tipo === 'error' ? 6000 : 3500);
}
export const errorToast = e => { console.error(e); toast(e?.message || 'Ocurrió un error', 'error'); };

// ------------------------------------------------------------------ paneles y diálogos
export function panel({ titulo, cuerpo = '', pie = '', ancho = false, centro = false, alCerrar }) {
  const o = document.createElement('div'); o.className = 'overlay' + (centro ? ' center' : '');
  o.innerHTML = `<div class="sheet${ancho ? ' wide' : ''}" role="dialog" aria-modal="true" aria-label="${esc(titulo)}">
    <div class="sheet-head"><h3>${esc(titulo)}</h3><button class="btn icon ghost" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
    <div class="sheet-body">${cuerpo}</div>${pie ? `<div class="sheet-foot">${pie}</div>` : ''}</div>`;
  const cerrar = () => { o.remove(); document.removeEventListener('keydown', k); alCerrar?.(); };
  const k = e => { if (e.key === 'Escape') cerrar(); };
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-cerrar]')) cerrar(); });
  document.addEventListener('keydown', k);
  document.body.append(o);
  setTimeout(() => $('input:not([type=hidden]),select,textarea', o)?.focus({ preventScroll: true }), 60);
  return { el: o, body: $('.sheet-body', o), cerrar };
}
export function confirmar(msg, { ok = 'Sí, continuar', peligro = false } = {}) {
  return new Promise(res => {
    const p = panel({ titulo: 'Confirmar', centro: true, cuerpo: `<p>${esc(msg)}</p>`,
      pie: `<button class="btn ghost" data-no>Cancelar</button><button class="btn ${peligro ? 'danger' : ''}" data-si>${esc(ok)}</button>`, alCerrar: () => res(false) });
    $('[data-no]', p.el).onclick = () => p.cerrar();
    $('[data-si]', p.el).onclick = () => { res(true); p.el.remove(); };
  });
}

// ------------------------------------------------------------------ formularios generados desde definiciones
// campo: { n, l, t, o, req, full, ayuda, min, max }
export function campoHTML(c, v, op = {}) {
  const val = v ?? '';
  const id = 'f_' + c.n;
  const lab = `<span>${esc(c.l)}${c.req ? ' <b class="req">*</b>' : ''}</span>`;
  const help = c.ayuda ? `<small class="help">${esc(c.ayuda)}</small>` : '';
  const req = c.req ? 'required' : '';
  let input;
  switch (c.t) {
    case 'textarea': input = `<textarea id="${id}" name="${c.n}" ${req} rows="3">${esc(val)}</textarea>`; break;
    case 'select': {
      const opts = (c.o || []).map(o => Array.isArray(o) ? o : [o, o]);
      input = `<select id="${id}" name="${c.n}" ${req}>${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(val) ? 'selected' : ''}>${esc(l || '—')}</option>`).join('')}</select>`; break;
    }
    case 'ref': { // select dinámico: op[c.o] = [[id, etiqueta]]
      const opts = op[c.o] || [];
      input = `<select id="${id}" name="${c.n}" ${req}><option value="">—</option>${opts.map(([k, l]) => `<option value="${esc(k)}" ${String(k) === String(val) ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`; break;
    }
    case 'paciente': {
      const lista = op.pacientes || [];
      const actual = lista.find(p => String(p[0]) === String(val));
      input = `<input id="${id}" list="dl_${id}" data-paciente="${c.n}" value="${esc(actual ? actual[1] : '')}" placeholder="Escriba nombre, CI o código…" autocomplete="off">
        <input type="hidden" name="${c.n}" value="${esc(val)}"><datalist id="dl_${id}">${lista.map(p => `<option value="${esc(p[1])}">`).join('')}</datalist>`; break;
    }
    case 'checks': {
      const sel = Array.isArray(val) ? val : [];
      input = `<div class="checks">${(c.o || []).map(o => `<label class="check"><input type="checkbox" name="${c.n}" value="${esc(o)}" ${sel.includes(o) ? 'checked' : ''}><span>${esc(o)}</span></label>`).join('')}</div>`; break;
    }
    case 'check': return `<label class="field check-line ${c.full ? 'full' : ''}"><input type="checkbox" name="${c.n}" ${val ? 'checked' : ''}> <span>${esc(c.l)}</span></label>`;
    case 'eva': {
      const n = val === '' || val == null ? '' : Number(val);
      input = `<div class="eva" role="radiogroup" aria-label="${esc(c.l)}">${Array.from({ length: 11 }, (_, i) =>
        `<label class="eva-${i}"><input type="radio" name="${c.n}" value="${i}" ${n === i ? 'checked' : ''}><span>${i}</span></label>`).join('')}</div>`; break;
    }
    case 'money': input = `<div class="money"><b>Bs</b><input id="${id}" name="${c.n}" type="number" step="0.01" min="0" inputmode="decimal" value="${esc(val)}" ${req}></div>`; break;
    case 'number': input = `<input id="${id}" name="${c.n}" type="number" inputmode="numeric" value="${esc(val)}" ${c.min != null ? `min="${c.min}"` : ''} ${c.max != null ? `max="${c.max}"` : ''} ${req}>`; break;
    default: input = `<input id="${id}" name="${c.n}" type="${c.t || 'text'}" value="${esc(c.t === 'time' ? hora(val) : val)}" ${req} ${c.t === 'tel' ? 'inputmode="tel"' : ''} ${c.t === 'password' ? 'autocomplete="new-password"' : ''}>`;
  }
  return `<label class="field ${c.full || ['textarea', 'checks', 'eva'].includes(c.t) ? 'full' : ''}" for="${id}">${lab}${input}${help}</label>`;
}
export function formHTML(secciones, v = {}, op = {}) {
  return secciones.map(([titulo, campos]) => `<fieldset class="fs"><legend>${esc(titulo)}</legend><div class="grid-form">${campos.map(c => campoHTML(c, v[c.n], op)).join('')}</div></fieldset>`).join('');
}
export function enlazarPacientes(form, op) {
  $$('[data-paciente]', form).forEach(inp => {
    const hid = $(`input[type=hidden][name="${inp.dataset.paciente}"]`, form);
    inp.addEventListener('input', () => {
      const m = (op.pacientes || []).find(p => p[1] === inp.value);
      hid.value = m ? m[0] : '';
      inp.dispatchEvent(new CustomEvent('paciente', { detail: m ? m[0] : null, bubbles: true }));
    });
  });
}
export function leerForm(form, secciones) {
  const fd = new FormData(form); const v = {}; const errores = [];
  for (const [, campos] of secciones) for (const c of campos) {
    let x;
    if (c.t === 'checks') x = fd.getAll(c.n);
    else if (c.t === 'check') x = fd.get(c.n) ? true : false;
    else {
      x = (fd.get(c.n) ?? '').toString().trim();
      if (['number', 'eva', 'money', 'ref', 'paciente'].includes(c.t)) x = x === '' ? null : Number(x);
      if (c.t === 'ref' && c.o === 'usuarios_txt') x = x || null;
      if (['date', 'time'].includes(c.t) && x === '') x = null;
    }
    if (c.req && (x === null || x === '' || (Array.isArray(x) && !x.length))) errores.push('Falta completar: ' + c.l);
    v[c.n] = x;
  }
  return { v, errores };
}

// Abre un formulario en panel lateral; onGuardar(v) debe devolver true/undefined para cerrar
export function abrirForm({ titulo, secciones, valores = {}, op = {}, ancho = false, onGuardar, pieExtra = '', alMontar, textoGuardar = 'Guardar', antes = '' }) {
  const p = panel({ titulo, ancho, cuerpo: `${antes}<form id="fpanel" novalidate>${formHTML(secciones, valores, op)}</form>`,
    pie: `${pieExtra}<span class="flex1"></span><button class="btn ghost" data-cerrar type="button">Cancelar</button>
      <button class="btn" type="submit" form="fpanel">${icon('check', 'sm')} ${esc(textoGuardar)}</button>` });
  const form = $('#fpanel', p.el);
  enlazarPacientes(form, op);
  alMontar?.(form, p);
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const { v, errores } = leerForm(form, secciones);
    if (errores.length) { toast(errores[0], 'error'); return; }
    const btn = $('button[type=submit]', p.el); btn.disabled = true;
    try { const r = await onGuardar(v, form); if (r !== false) p.cerrar(); }
    catch (err) { errorToast(err); }
    finally { btn.disabled = false; }
  });
  return p;
}

// ------------------------------------------------------------------ piezas
export const vacio = (txt, ic = 'inbox', accion = '') => `<div class="vacio">${icon(ic, 'xl')}<p>${esc(txt)}</p>${accion}</div>`;
export const avatar = (n, color) => `<span class="avatar" style="${color ? `--av:${esc(color)}` : ''}">${esc(iniciales(n))}</span>`;
export const estadoChip = e => {
  const m = { Programada: 'info', Confirmada: 'accent', Atendida: 'good', 'No asistió': 'bad', Cancelada: '', 'En tratamiento': 'accent', Alta: 'good',
    Nueva: 'warn', Contactada: 'info', Agendada: 'good', Descartada: '' };
  return `<span class="chip ${m[e] ?? ''}">${esc(e)}</span>`;
};
export function tabla(cols, filas, { vacioTxt = 'Sin registros', clase = '' } = {}) {
  if (!filas.length) return vacio(vacioTxt);
  return `<div class="tabla-wrap ${clase}"><table class="tabla"><thead><tr>${cols.map(c => `<th class="${c.cls || ''}">${esc(c.t)}</th>`).join('')}</tr></thead>
    <tbody>${filas.map(f => `<tr ${f._attr || ''}>${cols.map(c => `<td class="${c.cls || ''}" data-th="${esc(c.t)}">${c.f(f)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

// ------------------------------------------------------------------ gráficos SVG (con tooltip)
export function barras(datos, { series, alto = 220, fmt = bs0 } = {}) {
  // datos: [{label, valores:[...]}], series: [{nombre, color}]
  const W = 640, H = alto, pl = 8, pb = 26, pt = 10;
  const max = Math.max(1, ...datos.flatMap(d => d.valores)) * 1.1;
  const gw = (W - pl * 2) / datos.length; const n = series.length; const bw = Math.min(26, (gw - 14) / n);
  const y = v => pt + (H - pb - pt) * (1 - v / max);
  const lineas = [0.25, 0.5, 0.75, 1].map(f => `<line x1="0" x2="${W}" y1="${y(max * f / 1.1)}" y2="${y(max * f / 1.1)}" class="grid"/>`).join('');
  const bars = datos.map((d, i) => {
    const x0 = pl + i * gw + (gw - (bw * n + 2 * (n - 1))) / 2;
    return d.valores.map((v, k) => {
      const x = x0 + k * (bw + 2), yy = y(v), h = Math.max(0, H - pb - yy);
      const r = Math.min(4, bw / 2, h);
      return `<path class="bar" data-tip="${esc(d.label)} · ${esc(series[k].nombre)}: ${esc(fmt(v))}" fill="${series[k].color}"
        d="M${x},${H - pb} V${yy + r} Q${x},${yy} ${x + r},${yy} H${x + bw - r} Q${x + bw},${yy} ${x + bw},${yy + r} V${H - pb} Z"/>`;
    }).join('') + `<text x="${pl + i * gw + gw / 2}" y="${H - 8}" class="lbl" text-anchor="middle">${esc(d.label)}</text>`;
  }).join('');
  return `<div class="chart"><div class="legend">${series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.nombre)}</span>`).join('')}</div>
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Gráfico de barras">${lineas}<line x1="0" x2="${W}" y1="${H - pb}" y2="${H - pb}" class="base"/>${bars}</svg></div>`;
}
export function lineaEVA(puntos, { alto = 160 } = {}) {
  // puntos: [[fecha, antes, despues]]
  if (!puntos.length) return vacio('Aún no hay sesiones registradas', 'activity');
  const W = 560, H = alto, pl = 26, pr = 12, pt = 12, pb = 24;
  const x = i => pl + (puntos.length === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (puntos.length - 1));
  const y = v => pt + (H - pt - pb) * (1 - v / 10);
  const path = k => puntos.map((p, i) => p[k] == null ? '' : `${i && puntos[i - 1][k] != null ? 'L' : 'M'}${x(i)},${y(p[k])}`).join(' ');
  const pts = (k, c) => puntos.map((p, i) => p[k] == null ? '' : `<circle cx="${x(i)}" cy="${y(p[k])}" r="4.5" fill="${c}" stroke="var(--surface)" stroke-width="2"
    data-tip="Sesión ${i + 1} (${fecha(p[0])}) · ${k === 1 ? 'antes' : 'después'}: ${p[k]}/10"/>`).join('');
  const grid = [0, 5, 10].map(v => `<line x1="${pl}" x2="${W - pr}" y1="${y(v)}" y2="${y(v)}" class="grid"/><text x="${pl - 8}" y="${y(v) + 4}" class="lbl" text-anchor="end">${v}</text>`).join('');
  return `<div class="chart"><div class="legend"><span><i style="background:#c0352b"></i>Dolor antes</span><span><i style="background:#1d8893"></i>Dolor después</span></div>
    <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Evolución del dolor">${grid}
    <path d="${path(1)}" fill="none" stroke="#c0352b" stroke-width="2" stroke-dasharray="5 4" opacity=".75"/>
    <path d="${path(2)}" fill="none" stroke="#1d8893" stroke-width="2.4"/>${pts(1, '#c0352b')}${pts(2, '#1d8893')}
    <text x="${pl}" y="${H - 6}" class="lbl">${esc(fecha(puntos[0][0]))}</text><text x="${W - pr}" y="${H - 6}" class="lbl" text-anchor="end">${esc(fecha(puntos.at(-1)[0]))}</text></svg></div>`;
}
export function progreso(v, max, color = 'var(--accent)') {
  const p = max ? Math.min(100, Math.round(v / max * 100)) : 0;
  return `<div class="prog" title="${v} de ${max}"><i style="width:${p}%;background:${color}"></i></div>`;
}
// tooltip global para [data-tip]
let tip;
document.addEventListener('pointerover', e => {
  const t = e.target.closest?.('[data-tip]'); if (!t) { tip?.remove(); tip = null; return; }
  if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; document.body.append(tip); }
  tip.textContent = t.dataset.tip;
  const r = t.getBoundingClientRect();
  tip.style.left = Math.min(innerWidth - tip.offsetWidth - 8, Math.max(8, r.left + r.width / 2 - tip.offsetWidth / 2)) + 'px';
  tip.style.top = Math.max(8, r.top - tip.offsetHeight - 8) + 'px';
});

// ------------------------------------------------------------------ tema claro/oscuro
export function iniciarTema() {
  let t = null; try { t = localStorage.getItem('fisiomet_tema'); } catch { /* */ }
  if (t) document.documentElement.dataset.theme = t;
}
export function alternarTema() {
  const oscuro = document.documentElement.dataset.theme ? document.documentElement.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
  const nuevo = oscuro ? 'light' : 'dark';
  document.documentElement.dataset.theme = nuevo;
  try { localStorage.setItem('fisiomet_tema', nuevo); } catch { /* */ }
  return nuevo;
}

// ------------------------------------------------------------------ exportar
export function csv(nombre, cols, filas) {
  const e = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const txt = '﻿' + [cols.map(c => e(c[0])).join(';'), ...filas.map(f => cols.map(c => e(typeof c[1] === 'function' ? c[1](f) : f[c[1]])).join(';'))].join('\r\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([txt], { type: 'text/csv;charset=utf-8' }));
  a.download = nombre + '.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
export function imprimir(titulo, html, clinica = {}) {
  const w = window.open('', '_blank');
  if (!w) { toast('Permita las ventanas emergentes para imprimir', 'error'); return; }
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
  <style>body{font-family:Segoe UI,Arial,sans-serif;color:#1b1d36;margin:28px;font-size:13px}h1{font-size:20px;margin:0}h2{font-size:15px;margin:18px 0 6px;color:#43427c}
  .head{display:flex;gap:14px;align-items:center;border-bottom:3px solid #23939e;padding-bottom:10px;margin-bottom:14px}.head img{width:64px}
  table{width:100%;border-collapse:collapse;margin:6px 0}th,td{border:1px solid #cfd4e2;padding:6px 8px;text-align:left;vertical-align:top}th{background:#eef1f8}
  .r{text-align:right}.muted{color:#6b708c}.firma{margin-top:60px;display:flex;justify-content:space-around}.firma div{border-top:1px solid #333;padding-top:4px;width:220px;text-align:center}
  @media print{button{display:none}}</style></head><body>
  <div class="head"><img src="${location.origin + location.pathname.replace(/[^/]*$/, '')}assets/img/logo-mark.png" alt=""><div><h1>${esc(clinica.nombre || 'Fisiomet')}</h1>
  <div class="muted">${esc(clinica.eslogan || '')}<br>${esc([clinica.direccion, clinica.ciudad].filter(Boolean).join(', '))} · Tel. ${esc(clinica.telefono || '')}${clinica.nit ? ' · NIT ' + esc(clinica.nit) : ''}</div></div></div>
  ${html}<p style="margin-top:24px"><button onclick="print()">Imprimir</button></p><script>setTimeout(()=>print(),400)<\/script></body></html>`);
  w.document.close();
}
