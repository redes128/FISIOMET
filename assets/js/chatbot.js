// Asistente virtual de la página (sin IA externa: responde con la información del consultorio y deriva a WhatsApp)
// Reglas del consultorio: trato de usted, respuestas cortas, nunca diagnosticar ni prometer curación; ante señales de alarma -> emergencias.
import { icon } from './icons.js';
import { esc, wa } from './ui.js';

const n = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function iniciarChatbot({ getLang, getDatos, abrirReserva, T }) {
  const R = (lang, d) => {
    const c = d.clinica || {}; const sv = d.servicios || [];
    const precio = k => sv.find(s => k.test(n(s.nombre)))?.precio;
    const pc = precio(/consulta|evalua/) ?? 100, ps = precio(/^sesion|sesion de/) ?? 80;
    const usd = v => v ? ` (≈ USD ${(v / (Number(c.tipo_cambio_usd) || 6.96)).toFixed(0)})` : '';
    const L = {
      es: {
        saludo: '¡Hola! ¿En qué le puedo ayudar? Puede preguntarme por precios, horarios, ubicación o especialidades.',
        precio: `La consulta de evaluación cuesta Bs ${pc} y cada sesión de fisioterapia Bs ${ps}. En la evaluación se encuentra la causa del problema y se arma un plan personalizado. La atención a domicilio u hospital varía según la zona.`,
        horario: `Atendemos: ${c.horario || 'lunes a viernes 8:30–12:00 y 15:00–21:00, sábado 8:00–14:00'}. Domingo cerrado. Cada sesión dura 1 hora.`,
        ubicacion: `Estamos en ${c.direccion || 'Calle Junín 1166, Zona Cementerio'}, ${c.ciudad || 'Sucre'}. Aquí está el mapa: ${c.maps || ''}`,
        reservar: 'Con gusto. Puede dejar sus datos en el formulario de reserva y le confirmamos por WhatsApp. ¿Desea abrirlo?',
        domicilio: 'Sí, atendemos a domicilio, en hospitales, clínicas y hoteles. El costo varía según la zona; el Licenciado se lo confirma por WhatsApp.',
        pago: 'Puede pagar en efectivo (bolivianos o dólares), con QR o por transferencia. Siempre le damos recibo.',
        esp: 'Atendemos fisioterapia deportiva, traumatología, neurología, pediatría, geriatría, respiratoria, piso pélvico, quiropraxia, medicina tradicional china y estética.',
        dolor: 'Entiendo. ¿Desde cuándo tiene la molestia? Lo ideal es una consulta de evaluación: se encuentra la causa y se arma un plan para aliviar el dolor y recuperar movilidad. ¿Desea reservar?',
        alarma: 'Por lo que describe, le recomiendo acudir a un servicio de emergencias lo antes posible. Cuando esté estable, con gusto le ayudamos con la rehabilitación.',
        llevar: 'Traiga ropa cómoda y, si tiene, sus estudios (radiografías, resonancias) y la orden médica.',
        sesiones: 'Depende de cada caso. En la evaluación le damos un número estimado de sesiones y su avance se puede ver en la app.',
        extranjero: 'We speak English too! Atendemos a pacientes extranjeros con pasaporte, aceptamos dólares y damos recibo para su seguro de viaje. Sucre está a 2.800 m: hidrátese bien.',
        ninos: 'Sí, atendemos niños: fisioterapia pediátrica y estimulación temprana.',
        quien: 'Le atiende el Lic. Erwin Torrez Sossa, kinesiólogo fisioterapeuta, quiropráctico y MSc. en Electroterapia, con su equipo.',
        app: 'Cada paciente recibe usuario y contraseña para ver sus citas, avance, ejercicios y estado de cuenta. Use el botón "Ingresar".',
        medico: 'Si es médico y desea derivar pacientes, le creamos un usuario para seguir su avance. Escríbanos por WhatsApp.',
        gracias: '¡Con gusto! Le esperamos en Fisiomet.',
        nose: 'Esa consulta la responde mejor el Licenciado personalmente. ¿Le escribo por WhatsApp?',
      },
      en: {
        saludo: 'Hi! How can I help? Ask me about prices, opening hours, location or specialties.',
        precio: `An assessment visit is Bs ${pc}${usd(pc)} and each physiotherapy session is Bs ${ps}${usd(ps)}. Home, hotel or hospital visits depend on the area.`,
        horario: `Opening hours: Mon–Fri 8:30–12:00 and 15:00–21:00, Sat 8:00–14:00. Closed on Sundays. Sessions last 1 hour.`,
        ubicacion: `We are at ${c.direccion || 'Calle Junín 1166, Zona Cementerio'}, ${c.ciudad || 'Sucre'}. Map: ${c.maps || ''}`,
        reservar: 'Sure! Leave your details in the booking form and we will confirm on WhatsApp. Open it?',
        domicilio: 'Yes, we treat patients at home, hospitals, clinics and hotels. The cost depends on the area.',
        pago: 'You can pay cash (bolivianos or US dollars), by QR or bank transfer. You always get a receipt for your insurance.',
        esp: 'Sports, orthopedics, neurology, pediatrics, geriatrics, respiratory, pelvic floor, chiropractic, Chinese medicine and aesthetic physiotherapy.',
        dolor: 'I see. How long have you had it? The best first step is an assessment visit to find the cause and build a plan. Would you like to book?',
        alarma: 'From what you describe, please go to an emergency department as soon as possible. Once you are stable we will gladly help with rehabilitation.',
        llevar: 'Wear comfortable clothes and bring any scans (X-ray, MRI) and doctor’s notes you have.',
        sesiones: 'It depends on each case. We give you an estimate at the assessment and you can follow your progress in the app.',
        extranjero: 'Welcome! We treat international patients with a passport, accept US dollars and give receipts for travel insurance. Sucre is at 2,800 m — stay hydrated.',
        ninos: 'Yes, we treat children: pediatric physiotherapy and early stimulation.',
        quien: 'You will be treated by Lic. Erwin Torrez Sossa, physiotherapist, chiropractor and MSc in Electrotherapy, and his team.',
        app: 'Each patient gets a login to see appointments, progress, exercises and account. Use the "Sign in" button.',
        medico: 'If you are a physician who wants to refer patients, we create a login so you can follow their progress. Message us on WhatsApp.',
        gracias: 'You are welcome! See you at Fisiomet.',
        nose: 'That is best answered personally by our physiotherapist. Shall I open WhatsApp?',
      },
    };
    L.pt = { ...L.en, saludo: 'Olá! Como posso ajudar? Pergunte sobre preços, horários, localização ou especialidades.',
      precio: `A consulta de avaliação custa Bs ${pc}${usd(pc)} e cada sessão Bs ${ps}${usd(ps)}.`, horario: 'Seg–sex 8:30–12:00 e 15:00–21:00, sáb 8:00–14:00. Domingo fechado.',
      reservar: 'Claro! Deixe seus dados no formulário e confirmamos pelo WhatsApp. Abrir?', pago: 'Dinheiro (bolivianos ou dólares), QR ou transferência, sempre com recibo.',
      dolor: 'Entendo. Desde quando sente isso? O ideal é uma consulta de avaliação para encontrar a causa. Deseja agendar?',
      alarma: 'Pelo que descreve, procure uma emergência o quanto antes. Depois ajudamos com a reabilitação.', gracias: 'Por nada! Esperamos você no Fisiomet.',
      nose: 'Isso o fisioterapeuta responde melhor pessoalmente. Abro o WhatsApp?', extranjero: 'Bem-vindo! Atendemos estrangeiros com passaporte, aceitamos dólares e damos recibo para o seguro viagem.' };
    return L[lang] || L.es;
  };
  const INT = [
    ['alarma', /(dolor (de|en el) pecho|chest pain|desmay|faint|perdi(da|o) (de )?(fuerza|control)|no puedo (mover|orinar)|fiebre alta|accidente grave|sangr|paralisis subita|emergenc)/],
    ['gracias', /^(ok|okay|gracias|muchas gracias|thanks|thank you|obrigad)/],
    ['saludo', /^(hola|buen(os|as)|hi|hello|hey|ola|oi)\b/],
    ['precio', /(precio|costo|cuanto (cuesta|sale|cobra)|tarifa|price|cost|how much|quanto custa|valor|preco)/],
    ['horario', /(horario|hora|abren|atienden (el|los)|domingo|sabado|open|hours|when|horario de)/],
    ['ubicacion', /(donde|direccion|ubicacion|mapa|llegar|where|address|location|map|endereco|onde)/],
    ['domicilio', /(domicilio|casa|hospital|clinica|hotel|home|visita)/],
    ['pago', /(pag(o|ar)|qr|transfer|tarjeta|dolar|usd|efectivo|pay|card|cash|recibo|receipt|factura)/],
    ['ninos', /(nino|bebe|hijo|hija|child|kid|baby|crianca|pediatr)/],
    ['extranjero', /(extranjer|english|ingles|turista|tourist|travel|seguro de viaje|insurance|pasaporte|passport|altura|altitude)/],
    ['llevar', /(llevar|traer|ropa|wear|bring|levar)/],
    ['sesiones', /(cuantas sesiones|how many sessions|quantas sessoes|cuanto tiempo|how long)/],
    ['quien', /(quien|licenciado|doctor|fisioterapeuta|who|erwin|torrez|equipo)/],
    ['app', /(app|aplicacion|usuario|contrasena|ingresar|login|password|cuenta)/],
    ['medico', /(soy medico|derivar|referir|refer|i am a doctor|comision)/],
    ['esp', /(especialidad|tratan|atienden|servicio|specialt|treat|quiropr|piso pelvico|deportiv|neuro|acupuntura)/],
    ['reservar', /(reserv|cita|turno|agendar|appointment|book|consulta|agendamento)/],
    ['dolor', /(dolor|duele|molestia|lesion|esguince|hernia|ciatic|lumbal|espalda|cuello|rodilla|hombro|tobillo|pain|hurt|injur|back|neck|knee|shoulder|dor|torci|fractur|operad|contractura)/],
  ];
  const chips = { es: ['Precios', 'Horario', 'Ubicación', 'Reservar cita', 'Atienden a domicilio?', 'Hablo inglés'], en: ['Prices', 'Opening hours', 'Location', 'Book a visit', 'Home visits?', 'Payment'], pt: ['Preços', 'Horário', 'Localização', 'Agendar', 'Pagamento'] };

  const raiz = document.createElement('div');
  raiz.className = 'bot';
  raiz.innerHTML = `<button class="bot-fab" aria-label="Abrir asistente" aria-expanded="false">${icon('chat', 'lg')}<span class="bot-ping"></span></button>
    <section class="bot-win" hidden role="dialog" aria-label="Asistente"><header><img src="assets/img/logo-mark.png" alt=""><div><b data-bn></b><small>● en línea</small></div>
      <button class="btn icon ghost" data-x aria-label="Cerrar">${icon('x')}</button></header>
      <div class="bot-msgs" aria-live="polite"></div><div class="bot-chips"></div>
      <form class="bot-in"><input autocomplete="off" aria-label="Mensaje"><button class="btn icon" aria-label="Enviar">${icon('send')}</button></form></section>`;
  document.body.append(raiz);
  const fab = raiz.querySelector('.bot-fab'), win = raiz.querySelector('.bot-win'), msgs = raiz.querySelector('.bot-msgs'), form = raiz.querySelector('.bot-in'), inp = form.querySelector('input');
  const lnk = t => esc(t).replace(/(https?:\/\/\S+)/g, '<a href="$1" target="_blank" rel="noopener">$1</a>');
  const add = (t, quien = 'bot', extra = '') => {
    const m = document.createElement('div'); m.className = 'bm ' + quien; m.innerHTML = `<p>${quien === 'bot' ? lnk(t) : esc(t)}</p>${extra}`;
    msgs.append(m); msgs.scrollTop = msgs.scrollHeight;
  };
  const pintarChips = () => { const l = getLang(); raiz.querySelector('.bot-chips').innerHTML = (chips[l] || chips.es).map(c => `<button type="button">${esc(c)}</button>`).join(''); };
  const responder = txt => {
    const t = n(txt);
    // responde en el idioma en que le escriben (aunque la página esté en otro)
    const l = /(hola|cuanto|cuesta|precio|donde|que|tengo|dolor|horario|quiero|cita|gracias|atienden|puedo)/.test(t) ? 'es'
      : /(ola|oi|quanto|obrigad|voce|onde|preco|horario de)/.test(t) ? 'pt' : /(hi|hello|how|what|where|price|pain|book|thanks|do you|can i)/.test(t) ? 'en' : getLang();
    const d = getDatos(); const r = R(l, d); const c = d.clinica || {}; const k = (INT.find(([, re]) => re.test(t)) || ['nose'])[0];
    const waBtn = `<a class="btn wa sm" target="_blank" rel="noopener" href="${wa(c.whatsapp || c.telefono || '59170314588', txt)}">${icon('whatsapp', 'sm')} WhatsApp</a>`;
    const resBtn = `<button type="button" class="btn sm" data-reservar>${icon('calendar', 'sm')} ${esc(T().reservar)}</button>`;
    const extra = { reservar: resBtn, dolor: resBtn, precio: resBtn, nose: waBtn, domicilio: waBtn, medico: waBtn, alarma: '', ubicacion: c.maps ? `<a class="btn ghost sm" target="_blank" rel="noopener" href="${esc(c.maps)}">${icon('pin', 'sm')} Maps</a>` : '' }[k] || '';
    const escr = document.createElement('div'); escr.className = 'bm bot escribiendo'; escr.innerHTML = '<p><i></i><i></i><i></i></p>'; msgs.append(escr); msgs.scrollTop = msgs.scrollHeight;
    setTimeout(() => { escr.remove(); add(r[k] || r.nose, 'bot', extra); }, 550);
  };
  let abierto = false;
  const abrir = v => {
    abierto = v; win.hidden = !v; fab.setAttribute('aria-expanded', v); raiz.classList.toggle('on', v);
    raiz.querySelector('[data-bn]').textContent = T().bot_nombre; inp.placeholder = T().bot_ph;
    if (v && !msgs.children.length) { add(T().bot_hola); pintarChips(); }
    if (v) setTimeout(() => inp.focus(), 50);
  };
  fab.onclick = () => abrir(!abierto);
  raiz.querySelector('[data-x]').onclick = () => abrir(false);
  form.onsubmit = e => { e.preventDefault(); const t = inp.value.trim(); if (!t) return; add(t, 'yo'); inp.value = ''; responder(t); };
  raiz.addEventListener('click', e => {
    const ch = e.target.closest('.bot-chips button'); if (ch) { add(ch.textContent, 'yo'); responder(ch.textContent); }
    if (e.target.closest('[data-reservar]')) { abrir(false); abrirReserva(); }
  });
  return { abrir, idioma: () => { msgs.innerHTML = ''; if (abierto) { add(T().bot_hola); } pintarChips(); } };
}
