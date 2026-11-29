// Página pública de Fisiomet
import { api, MODO_DEMO } from './db.js';
import { icon } from './icons.js';
import { TXT } from './i18n.js';
import { esc, $, $$, wa, toast, iniciarTema, alternarTema } from './ui.js';
const fechaLarga = f => new Intl.DateTimeFormat({ es: 'es-BO', en: 'en-US', pt: 'pt-BR' }[lang] || 'es-BO', { weekday: 'long', day: 'numeric', month: 'long' }).format(new Date(f + 'T12:00:00'));
import { iniciarChatbot } from './chatbot.js';

iniciarTema();
let lang = (() => { try { return localStorage.getItem('fisiomet_lang'); } catch { return null; } })() || (/^en/.test(navigator.language) ? 'en' : /^pt/.test(navigator.language) ? 'pt' : 'es');
const T = () => TXT[lang] || TXT.es;
let datos = { clinica: { nombre: 'Fisiomet', direccion: 'Calle Junín 1166, Zona Cementerio', ciudad: 'Sucre, Bolivia', telefono: '70314588', whatsapp: '59170314588', maps: 'https://maps.app.goo.gl/7esaDTBPwKe4XFop9', facebook: 'https://www.facebook.com/fisio.met.2025', instagram: 'https://www.instagram.com/fisio_met', tiktok: 'https://www.tiktok.com/@fisiomet', tipo_cambio_usd: 6.96 }, servicios: [], equipo: [], cierres: [] };
let galeria = [];

// Horario (hora de Bolivia, UTC-4)
const HOR = { 1: [['08:30', '12:00'], ['15:00', '21:00']], 2: [['08:30', '12:00'], ['15:00', '21:00']], 3: [['08:30', '12:00'], ['15:00', '21:00']], 4: [['08:30', '12:00'], ['15:00', '21:00']], 5: [['08:30', '12:00'], ['15:00', '21:00']], 6: [['08:00', '14:00']], 0: [] };
function estadoAhora() {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'America/La_Paz', weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(new Date()).map(x => [x.type, x.value]));
  const d = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(p.weekday); const hm = `${p.hour === '24' ? '00' : p.hour}:${p.minute}`;
  const hoyISO = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/La_Paz' }).format(new Date());
  const cerradoHoy = datos.cierres.some(c => hoyISO >= c.fecha && hoyISO <= (c.hasta || c.fecha));
  const tramo = !cerradoHoy && HOR[d].find(([a, b]) => hm >= a && hm < b);
  if (tramo) return { abierto: true, txt: `${T().abierto} · ${T().hoy_cierra} ${tramo[1]}` };
  const sig = !cerradoHoy && HOR[d].find(([a]) => hm < a);
  return { abierto: false, txt: `${T().cerrado}${sig ? ` · ${T().manana} ${sig[0]}` : ''}` };
}

const svPrecio = s => s.precio ? `<b>Bs ${esc(s.precio)}</b><small>${T().aprox} USD ${(s.precio / (Number(datos.clinica.tipo_cambio_usd) || 6.96)).toFixed(0)}</small>` : `<b class="consultar">${T().consultar}</b>`;

function render() {
  const t = T(); const c = datos.clinica; const telWa = c.whatsapp || c.telefono || '59170314588';
  document.documentElement.lang = lang;
  const est = estadoAhora();
  const serv = datos.servicios.length ? datos.servicios : [{ nombre: 'Consulta / evaluación', nombre_en: 'Assessment visit', precio: 100, descripcion: '' }, { nombre: 'Sesión de fisioterapia', nombre_en: 'Physiotherapy session', precio: 80 }, { nombre: 'Atención a domicilio / hospital', nombre_en: 'Home / hospital visit', precio: 0 }];
  const equipo = datos.equipo.length ? datos.equipo : [{ nombre: 'Lic. Erwin Torrez Sossa', profesion: 'Kinesiólogo Fisioterapeuta · Quiropráctico · MSc. en Electroterapia', especialidades: 'Deportiva, traumatología, neurología, pediatría, geriatría, neumología, estética, quiropraxia, medicina tradicional china, uroginecología' }];
  $('#raiz').innerHTML = `
  <header class="nav" id="nav"><div class="wrap nav-in">
    <a href="#inicio" class="logo"><img src="assets/img/logo-mark.png" alt="" width="40" height="40"><span>Fisio<b>Met</b></span></a>
    <nav class="links" id="links">${[['especialidades', t.nav_esp], ['como', t.nav_como], ['extranjeros', t.nav_ext], ['medicos', t.nav_med], ['precios', t.nav_precios], ['faq', t.nav_faq], ['contacto', t.nav_contacto]].map(([h, n]) => `<a href="#${h}">${n}</a>`).join('')}</nav>
    <div class="nav-acc">
      <div class="lang" role="group" aria-label="Idioma">${['es', 'en', 'pt'].map(l => `<button data-lang="${l}" class="${l === lang ? 'on' : ''}">${l.toUpperCase()}</button>`).join('')}</div>
      <button class="btn icon ghost" data-tema aria-label="Tema">${icon('moon')}</button>
      <button class="btn" data-login>${icon('login', 'sm')} <span>${t.ingresar}</span></button>
      <button class="btn icon ghost hamb" data-menu aria-label="Menú">${icon('menu')}</button>
    </div></div></header>

  <section class="hero" id="inicio"><div class="hero-bg" aria-hidden="true"><i class="b1"></i><i class="b2"></i><i class="b3"></i><div class="grid-bg"></div></div>
    <div class="wrap hero-in">
      <div class="hero-txt">
        <span class="tag">${icon('sparkles', 'sm')} ${t.hero_tag}</span>
        <h1>${t.hero_t1} <span class="grad">${t.hero_t2}</span></h1>
        <p class="lead">${t.hero_p}</p>
        <div class="hero-cta"><button class="btn lg" data-reservar>${icon('calendar', 'sm')} ${t.reservar}</button>
          <a class="btn wa lg" target="_blank" rel="noopener" href="${wa(telWa, lang === 'es' ? 'Hola, quisiera información para una cita.' : 'Hello, I would like to book an appointment.')}">${icon('whatsapp', 'sm')} ${t.whatsapp}</a></div>
        <div class="estado ${est.abierto ? 'on' : ''}"><i></i>${esc(est.txt)}</div>
        <div class="stats"><div><b>10</b><span>${t.st_esp}</span></div><div><b>${t.st_ses_v}</b><span>${t.st_ses}</span></div><div><b>${t.st_lugar_v}</b><span>${t.st_lugar}</span></div></div>
      </div>
      <div class="hero-vis" aria-hidden="true">
        <div class="orbe"><div class="anillo a1"></div><div class="anillo a2"></div><div class="anillo a3"></div><img src="assets/img/logo-mark.png" alt=""></div>
        <div class="flot f1">${icon('activity')}<div><small>${lang === 'en' ? 'Pain (VAS)' : lang === 'pt' ? 'Dor (EVA)' : 'Dolor (EVA)'}</small><b>8 → 2</b></div></div>
        <div class="flot f2">${icon('calendar')}<div><small>${lang === 'en' ? 'Next session' : lang === 'pt' ? 'Próxima sessão' : 'Próxima sesión'}</small><b>${lang === 'en' ? 'Tue 16:00' : 'Mar 16:00'}</b></div></div>
        <div class="flot f3">${icon('bell')}<div><small>${lang === 'en' ? 'Your doctor' : lang === 'pt' ? 'Seu médico' : 'Su médico'}</small><b>${lang === 'en' ? 'was notified ✓' : lang === 'pt' ? 'foi avisado ✓' : 'fue avisado ✓'}</b></div></div>
      </div>
    </div></section>

  ${datos.cierres.length ? `<div class="wrap">${datos.cierres.map(z => `<div class="aviso">${icon('megaphone', 'sm')} <b>${t.cierre_t}:</b> ${esc(fechaLarga(z.fecha))}${z.hasta ? ' – ' + esc(fechaLarga(z.hasta)) : ''} · ${esc(z.motivo || '')}</div>`).join('')}</div>` : ''}

  <section class="sec" id="especialidades"><div class="wrap">
    <div class="sec-t rv"><span class="eyebrow">${icon('heart', 'sm')} Fisiomet</span><h2>${t.esp_t}</h2><p>${t.esp_p}</p></div>
    <div class="esp-grid">${t.E.map(([ic, n, d], i) => `<article class="esp rv" style="--d:${i * 40}ms"><span class="esp-ic">${icon(ic, 'lg')}</span><h3>${n}</h3><p>${d}</p></article>`).join('')}</div>
    <div class="cond rv"><h3>${t.cond_t}</h3><div class="cond-chips">${t.C.map(x => `<span>${x}</span>`).join('')}</div></div>
  </div></section>

  <section class="sec alt" id="tecnologia"><div class="wrap two">
    <div class="sec-t rv left"><span class="eyebrow">${icon('bolt', 'sm')} MSc. Electroterapia</span><h2>${t.tec_t}</h2><p>${t.tec_p}</p>
      <div class="lugares">${t.L.map(([ic, n, d]) => `<div class="lugar">${icon(ic)}<div><b>${n}</b><small>${d}</small></div></div>`).join('')}</div></div>
    <div class="tec-grid">${t.TEC.map(([ic, n, d], i) => `<div class="tec rv" style="--d:${i * 50}ms">${icon(ic, 'lg')}<b>${n}</b><small>${d}</small></div>`).join('')}</div>
  </div></section>

  <section class="sec" id="como"><div class="wrap">
    <div class="sec-t rv"><span class="eyebrow">${icon('target', 'sm')} 1 · 2 · 3 · 4</span><h2>${t.como_t}</h2><p>${t.como_p}</p></div>
    <ol class="pasos">${t.P.map(([n, d], i) => `<li class="rv" style="--d:${i * 70}ms"><span class="num">${i + 1}</span><h3>${n}</h3><p>${d}</p></li>`).join('')}</ol>
  </div></section>

  <section class="sec alt" id="equipo"><div class="wrap">
    <div class="sec-t rv"><h2>${t.equipo_t}</h2></div>
    <div class="equipo">${equipo.map(p => `<article class="miembro rv">${p.foto_url ? `<img src="${esc(p.foto_url)}" alt="${esc(p.nombre)}" loading="lazy">` : `<div class="foto-ph">${icon('user', 'xl')}</div>`}
      <div><h3>${esc(p.nombre)}</h3><p class="prof">${esc(p.profesion || '')}</p><p class="small">${esc(p.especialidades || '')}</p>${p.bio ? `<p>${esc(p.bio)}</p>` : ''}</div></article>`).join('')}</div>
  </div></section>

  ${galeria.length ? `<section class="sec" id="galeria"><div class="wrap"><div class="sec-t rv"><h2>${t.galeria_t}</h2></div>
    <div class="galeria">${galeria.map((g, i) => `<figure class="rv" style="--d:${i * 40}ms"><img src="assets/img/galeria/${esc(g.archivo)}" alt="${esc(g.texto || 'Fisiomet')}" loading="lazy">${g.texto ? `<figcaption>${esc(g.texto)}</figcaption>` : ''}</figure>`).join('')}</div></div></section>` : ''}

  <section class="sec ext" id="extranjeros"><div class="wrap">
    <div class="sec-t rv"><span class="eyebrow">${icon('globe', 'sm')} Welcome · Bienvenido · Bem-vindo</span><h2>${t.ext_t}</h2><p>${t.ext_p}</p></div>
    <div class="ext-grid">${t.X.map(([ic, n, d], i) => `<div class="ext-c rv" style="--d:${i * 60}ms">${icon(ic, 'lg')}<h3>${n}</h3><p>${d}</p></div>`).join('')}</div>
  </div></section>

  <section class="sec" id="app"><div class="wrap two">
    <div class="phone rv" aria-hidden="true"><div class="phone-in">
      <div class="ph-top"><img src="assets/img/logo-mark.png" alt=""><b>Fisiomet</b></div>
      <div class="ph-card grad-card"><small>${lang === 'en' ? 'Next appointment' : lang === 'pt' ? 'Próxima consulta' : 'Su próxima cita'}</small><b>${lang === 'en' ? 'Tuesday · 16:00' : 'Martes · 16:00'}</b></div>
      <div class="ph-ring"><div class="ring" style="--p:70"><b>7<small>/10</small></b><span>${lang === 'en' ? 'sessions' : 'sesiones'}</span></div><div class="ring g" style="--p:80"><b>2<small>/10</small></b><span>${lang === 'en' ? 'pain' : 'dolor'}</span></div></div>
      <div class="ph-card">${icon('run', 'sm')} <span>${lang === 'en' ? 'Stretch 10 reps · twice a day' : 'Estiramiento 10 rep. · 2 veces al día'}</span></div>
      <div class="ph-card">${icon('bell', 'sm')} <span>${lang === 'en' ? 'Reminder: session tomorrow' : 'Recordatorio: sesión mañana'}</span></div>
    </div></div>
    <div class="sec-t rv left"><span class="eyebrow">${icon('smartphone', 'sm')} App · PWA</span><h2>${t.app_t}</h2><p>${t.app_p}</p>
      <ul class="lista-ok">${t.A.map(x => `<li>${icon('check', 'sm')} ${x}</li>`).join('')}</ul>
      <button class="btn" data-login>${icon('login', 'sm')} ${t.ingresar}</button></div>
  </div></section>

  <section class="sec alt" id="medicos"><div class="wrap two">
    <div class="sec-t rv left"><span class="eyebrow">${icon('stethoscope', 'sm')} ${t.nav_med}</span><h2>${t.med_t}</h2><p>${t.med_p}</p>
      <ul class="lista-ok">${t.M.map(x => `<li>${icon('check', 'sm')} ${x}</li>`).join('')}</ul>
      <a class="btn accent" target="_blank" rel="noopener" href="${wa(telWa, lang === 'en' ? 'Hello, I am a physician and would like to refer patients to Fisiomet.' : 'Hola, soy médico y me gustaría derivar pacientes a Fisiomet.')}">${icon('handshake', 'sm')} ${t.med_cta}</a></div>
    <div class="med-demo rv" aria-hidden="true"><div class="md-h">${icon('users')} <b>${lang === 'en' ? 'My referred patients' : 'Mis pacientes derivados'}</b></div>
      ${[['M. Rojas', 9, 10, 'good', '8 → 1'], ['J. Ayala', 5, 10, 'accent', '7 → 4'], ['L. Fernández', 3, 12, 'warn', '9 → 6']].map(([nn, a, b, cl, e]) => `<div class="md-p"><span class="av">${nn[0]}</span><div><b>${nn}</b><div class="bar"><i style="width:${a / b * 100}%"></i></div></div><span class="pill ${cl}">${a}/${b}</span><span class="eva">${e}</span></div>`).join('')}
    </div>
  </div></section>

  <section class="sec" id="precios"><div class="wrap">
    <div class="sec-t rv"><h2>${t.precios_t}</h2><p>${t.precios_p}</p></div>
    <div class="precios">${serv.map((s, i) => `<article class="precio rv ${i === 0 ? 'dest' : ''}" style="--d:${i * 60}ms"><h3>${esc(lang !== 'es' && s.nombre_en ? s.nombre_en : s.nombre)}</h3>${s.descripcion && lang === 'es' ? `<p>${esc(s.descripcion)}</p>` : ''}<div class="monto">${svPrecio(s)}</div></article>`).join('')}</div>
  </div></section>

  <section class="sec alt" id="faq"><div class="wrap narrow">
    <div class="sec-t rv"><h2>${t.faq_t}</h2></div>
    <div class="faq">${t.F.map(([q, a]) => `<details class="rv"><summary>${q}${icon('chevronDown', 'sm')}</summary><p>${a}</p></details>`).join('')}</div>
  </div></section>

  <section class="sec" id="reservar"><div class="wrap two">
    <div class="sec-t rv left"><span class="eyebrow">${icon('calendar', 'sm')} ${t.reservar}</span><h2>${t.res_t}</h2><p>${t.res_p}</p>
      <div class="contacto-mini"><a href="tel:${esc(c.telefono || '')}">${icon('phone')} ${esc(c.telefono || '')}</a><a target="_blank" rel="noopener" href="${wa(telWa)}">${icon('whatsapp')} WhatsApp</a></div></div>
    <form class="reserva card rv" id="freserva">
      <label class="field"><span>${t.f_nombre} *</span><input name="nombre" required autocomplete="name"></label>
      <label class="field"><span>${t.f_tel} *</span><input name="telefono" required type="tel" autocomplete="tel" inputmode="tel"></label>
      <div class="dos"><label class="field"><span>${t.f_email}</span><input name="email" type="email" autocomplete="email"></label>
      <label class="field"><span>${t.f_pais}</span><input name="pais" list="paises" value="${lang === 'es' ? 'Bolivia' : ''}"><datalist id="paises">${['Bolivia', 'Argentina', 'Brasil', 'Chile', 'Perú', 'Colombia', 'México', 'España', 'Estados Unidos', 'Alemania', 'Francia', 'Reino Unido', 'Países Bajos', 'Canadá', 'Australia', 'Suiza', 'Italia', 'Israel'].map(p => `<option value="${p}">`).join('')}</datalist></label></div>
      <label class="field"><span>${t.f_motivo} *</span><textarea name="motivo" required rows="3"></textarea></label>
      <div class="dos"><label class="field"><span>${t.f_fecha}</span><input name="fecha" type="date" min="${new Date().toISOString().slice(0, 10)}"></label>
      <label class="field"><span>${t.f_hora}</span><select name="hora"><option>${t.f_man}</option><option>${t.f_tar}</option></select></label></div>
      <label class="field"><span>${t.f_lugar}</span><select name="lugar">${t.L.map(([, n]) => `<option>${n}</option>`).join('')}</select></label>
      <input name="web" class="hp" tabindex="-1" autocomplete="off" aria-hidden="true">
      <button class="btn lg block">${icon('send', 'sm')} ${t.f_enviar}</button><p class="small muted">${icon('lock', 'sm')} ${t.f_priv}</p>
    </form>
  </div></section>

  <section class="sec alt" id="contacto"><div class="wrap two">
    <div class="sec-t rv left"><h2>${t.contacto_t}</h2>
      <div class="datos-c"><div>${icon('pin')}<div><small>${t.direccion}</small><b>${esc(c.direccion || '')}, ${esc(c.ciudad || 'Sucre')}</b></div></div>
      <div>${icon('clock')}<div><small>${t.horario}</small><b>${lang === 'es' ? esc(c.horario || '') : 'Mon–Fri 8:30–12:00 · 15:00–21:00 · Sat 8:00–14:00'}</b></div></div>
      <div>${icon('phone')}<div><small>${t.telefono}</small><b><a href="tel:${esc(c.telefono || '')}">${esc(c.telefono || '')}</a></b></div></div></div>
      <div class="acc">${c.maps ? `<a class="btn" target="_blank" rel="noopener" href="${esc(c.maps)}">${icon('pin', 'sm')} ${t.como_llegar}</a>` : ''}
        ${c.facebook ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(c.facebook)}">Facebook</a>` : ''}${c.instagram ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(c.instagram)}">Instagram</a>` : ''}${c.tiktok ? `<a class="btn ghost" target="_blank" rel="noopener" href="${esc(c.tiktok)}">TikTok</a>` : ''}</div></div>
    <div class="mapa rv"><iframe title="Mapa Fisiomet" loading="lazy" referrerpolicy="no-referrer-when-downgrade" src="https://www.google.com/maps?q=${encodeURIComponent((c.direccion || 'Calle Junín 1166, Zona Cementerio') + ', Sucre, Bolivia')}&output=embed"></iframe></div>
  </div></section>

  <footer class="pie"><div class="wrap pie-in"><div><a href="#inicio" class="logo"><img src="assets/img/logo-mark.png" alt="" width="36" height="36"><span>Fisio<b>Met</b></span></a><p>${t.pie}</p><p class="small">${t.pie_aviso}</p></div>
    <div class="small">© ${new Date().getFullYear()} ${esc(c.nombre || 'Fisiomet')}${c.nit ? ' · NIT ' + esc(c.nit) : ''} · <a href="#" data-login>${t.ingresar}</a></div></div></footer>`;
  animar();
}

// ---------------------------------------------------------------- panel lateral "Ingresar"
function panelLogin() {
  const t = T();
  const o = document.createElement('div'); o.className = 'overlay';
  o.innerHTML = `<aside class="sheet login-side" role="dialog" aria-modal="true" aria-label="${t.login_t}">
    <div class="sheet-head"><img src="assets/img/logo-mark.png" alt="" width="34"><h3>${t.login_t}</h3><button class="btn icon ghost" data-cerrar aria-label="Cerrar">${icon('x')}</button></div>
    <div class="sheet-body"><p class="muted">${t.login_p}</p>
      <div class="quien">${t.login_quien.map(([ic, n, d]) => `<div>${icon(ic)}<div><b>${n}</b><small>${d}</small></div></div>`).join('')}</div>
      <form id="flog" class="grid-l">
        <div class="alerta bad" hidden data-err></div>
        <label class="field"><span>${t.login_u}</span><input name="usuario" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>
        <label class="field"><span>${t.login_c}</span><input name="clave" type="password" required autocomplete="current-password"></label>
        <button class="btn lg block">${icon('login', 'sm')} ${t.login_b}</button>
        <p class="small muted">${t.login_olv}</p>
        ${MODO_DEMO ? `<div class="demo-box small"><b>${icon('sparkles', 'sm')} Demo</b> · admin / admin123 · secretaria, contable, fisio, medico, paciente / demo123</div>` : ''}
      </form></div></aside>`;
  const cerrar = () => o.remove();
  o.addEventListener('click', e => { if (e.target === o || e.target.closest('[data-cerrar]')) cerrar(); });
  document.addEventListener('keydown', function k(e) { if (e.key === 'Escape') { cerrar(); document.removeEventListener('keydown', k); } });
  document.body.append(o);
  const f = $('#flog', o); setTimeout(() => f.usuario.focus(), 80);
  f.onsubmit = async e => {
    e.preventDefault(); const b = $('button', f); b.disabled = true;
    try { await api.login(f.usuario.value, f.clave.value, true); location.href = 'app.html'; }
    catch (err) { const a = $('[data-err]', f); a.hidden = false; a.textContent = err.message; b.disabled = false; }
  };
}

// ---------------------------------------------------------------- eventos
function enlazar() {
  document.addEventListener('click', e => {
    const x = e.target.closest('[data-lang],[data-login],[data-reservar],[data-tema],[data-menu],#links a');
    if (!x) return;
    if (x.dataset.lang) { lang = x.dataset.lang; try { localStorage.setItem('fisiomet_lang', lang); } catch { /* */ } render(); bot.idioma(); }
    if (x.hasAttribute('data-login')) { e.preventDefault(); panelLogin(); }
    if (x.hasAttribute('data-reservar')) abrirReserva();
    if (x.hasAttribute('data-tema')) alternarTema();
    if (x.hasAttribute('data-menu')) $('#links').classList.toggle('on');
    if (x.closest('#links')) $('#links').classList.remove('on');
  });
  document.addEventListener('submit', async e => {
    if (e.target.id !== 'freserva') return;
    e.preventDefault(); const f = e.target;
    if (f.web.value) return; // anti-spam
    const b = $('button', f); b.disabled = true;
    try {
      await api.insertPublic('solicitudes', { tipo: 'cita_web', nombre: f.nombre.value.trim(), telefono: f.telefono.value.trim(), email: f.email.value.trim() || null, pais: f.pais.value.trim() || null,
        idioma: lang, motivo: f.motivo.value.trim(), preferencia_fecha: f.fecha.value || null, preferencia_hora: f.hora.value, lugar: f.lugar.value, estado: 'Nueva' });
      f.innerHTML = `<div class="exito-web">${icon('check', 'xl')}<h3>${T().f_ok}</h3><a class="btn wa" target="_blank" rel="noopener" href="${wa(datos.clinica.whatsapp || datos.clinica.telefono, `${lang === 'es' ? 'Hola, acabo de solicitar una cita en la web. Soy' : 'Hello, I just requested an appointment on the website. I am'} ${f.nombre.value}`)}">${icon('whatsapp', 'sm')} WhatsApp</a></div>`;
    } catch (err) { toast(err.message, 'error'); b.disabled = false; }
  });
  addEventListener('scroll', () => $('#nav')?.classList.toggle('scrolled', scrollY > 20), { passive: true });
}
function abrirReserva() { document.getElementById('reservar').scrollIntoView({ behavior: 'smooth' }); setTimeout(() => $('#freserva [name=nombre]')?.focus({ preventScroll: true }), 600); }

let obs;
function animar() {
  obs?.disconnect();
  if (!('IntersectionObserver' in window)) { $$('.rv').forEach(x => x.classList.add('in')); return; }
  obs = new IntersectionObserver(es => es.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); obs.unobserve(x.target); } }), { rootMargin: '0px 0px -8% 0px' });
  $$('.rv').forEach(x => obs.observe(x));
}

// ---------------------------------------------------------------- arranque
enlazar();
render();
const bot = iniciarChatbot({ getLang: () => lang, getDatos: () => datos, abrirReserva, T });
(async () => {
  try { const d = await api.publico(); datos = { ...datos, ...d, clinica: { ...datos.clinica, ...d.clinica } }; } catch (e) { console.warn('Sin datos públicos', e); }
  try { const r = await fetch('assets/img/galeria/galeria.json', { cache: 'no-cache' }); if (r.ok) galeria = (await r.json()).filter(g => g.archivo); } catch { /* sin galería */ }
  render();
  if (location.hash && document.querySelector(location.hash)) document.querySelector(location.hash).scrollIntoView();
})();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
