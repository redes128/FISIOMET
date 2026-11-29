// Datos de PRUEBA del modo demo (personas ficticias). No se usan cuando Supabase está configurado.
export function semilla() {
  const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
  const iso = d => new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const dia = n => { const d = new Date(hoy); d.setDate(d.getDate() + n); return iso(d); };
  const habil = n => { // n días hábiles (lun-sáb) desde hoy
    const d = new Date(hoy); let k = 0; const paso = n >= 0 ? 1 : -1;
    while (k !== n) { d.setDate(d.getDate() + paso); if (d.getDay() !== 0) k += paso; }
    return iso(d);
  };
  const ts = f => f + 'T14:00:00.000Z';

  const D = {
    _seq: { recibo: 0, notificaciones: 0 }, _archivos: {},
    config: [
      { clave: 'clinica', valor: {
        nombre: 'Fisiomet', eslogan: 'Salud que te mueve', direccion: 'Calle Junín 1166, Zona Cementerio', ciudad: 'Sucre, Bolivia',
        telefono: '70314588', whatsapp: '59170314588', email: '', nit: '', maps: 'https://maps.app.goo.gl/7esaDTBPwKe4XFop9',
        horario: 'Lunes a viernes 8:30–12:00 y 15:00–21:00 · Sábado 8:00–14:00', facebook: 'https://www.facebook.com/fisio.met.2025', tiktok: 'https://www.tiktok.com/@fisiomet',
        instagram: 'https://www.instagram.com/fisio_met', tipo_cambio_usd: 6.96 } },
      { clave: 'landing', valor: {} },
    ],
    profesionales: [
      { id: 1, nombre: 'Lic. Erwin Torrez Sossa', profesion: 'Kinesiólogo Fisioterapeuta · Quiropráctico · MSc. en Electroterapia',
        especialidades: 'Deportiva, traumatología, neurología, pediatría, geriatría, neumología, estética, quiropraxia, medicina tradicional china, uroginecología',
        matricula: '', ci: '', telefono: '70314588', email: '', comision_pct: 0, color: '#43427c', activo: true, bio: 'Fundador de Fisiomet.' },
      { id: 2, nombre: 'Lic. Ana Quiroga (demo)', profesion: 'Fisioterapeuta', especialidades: 'Pediatría, piso pélvico',
        matricula: '', ci: '', telefono: '', email: '', comision_pct: 40, color: '#23939e', activo: true, bio: '' },
    ],
    servicios: [
      { id: 1, nombre: 'Consulta / evaluación', nombre_en: 'Assessment visit', descripcion: 'Evaluación completa, diagnóstico fisioterapéutico y plan personalizado', precio: 100, duracion_min: 60, publico: true, activo: true },
      { id: 2, nombre: 'Sesión de fisioterapia', nombre_en: 'Physiotherapy session', descripcion: 'Sesión de tratamiento de 1 hora', precio: 80, duracion_min: 60, publico: true, activo: true },
      { id: 3, nombre: 'Atención a domicilio / hospital', nombre_en: 'Home / hospital visit', descripcion: 'El costo varía según la zona', precio: 0, duracion_min: 60, publico: true, activo: true },
      { id: 4, nombre: 'Paquete 10 sesiones', nombre_en: '10-session package', descripcion: 'Tratamiento completo', precio: 700, duracion_min: 60, publico: false, activo: true },
    ],
    medicos: [
      { id: 1, nombre: 'Dr. Marco Salazar (demo)', especialidad: 'Traumatología y ortopedia', centro: 'Hospital Santa Bárbara', telefono: '70000001', email: '', comision_tipo: 'porcentaje', comision_valor: 10, activo: true, creado: ts(dia(-150)) },
      { id: 2, nombre: 'Dra. Paola Méndez (demo)', especialidad: 'Neurología', centro: 'Clínica privada', telefono: '70000002', email: '', comision_tipo: 'porcentaje', comision_valor: 20, activo: true, creado: ts(dia(-120)) },
      { id: 3, nombre: 'Dr. Luis Arancibia (demo)', especialidad: 'Medicina deportiva', centro: 'Consultorio propio', telefono: '70000003', email: '', comision_tipo: 'fijo_sesion', comision_valor: 10, activo: true, creado: ts(dia(-90)) },
    ],
    pacientes: [], fichas: [], sesiones: [], citas: [], cargos: [], pagos: [], egresos: [], liquidaciones: [], archivos: [],
    solicitudes: [], cierres: [], notificaciones: [], push_subs: [], bitacora: [], perfiles: [], auth: [],
  };

  const P = [
    ['Gian Carlos', 'Gutiérrez Flores', 'M', '1991-03-14', 'Boliviana', 'es', 1, 'porcentaje', 10, 'Lumbalgia mecánica', 'Dolor lumbar al levantarse', -40],
    ['María Elena', 'Rojas Vargas', 'F', '1968-07-02', 'Boliviana', 'es', 2, 'porcentaje', 20, 'Secuela de ACV (hemiparesia derecha)', 'Rehabilitación post ACV', -75],
    ['Emma', 'Müller', 'F', '1996-11-20', 'Alemana', 'en', null, 'ninguna', 0, 'Esguince de tobillo grado II', 'Torcedura de tobillo en caminata', -12],
    ['John', 'Carter', 'M', '1984-05-09', 'Estadounidense', 'en', null, 'ninguna', 0, 'Cervicalgia postural', 'Dolor de cuello por trabajo remoto', -20],
    ['Rodrigo', 'Paredes Mamani', 'M', '2001-09-30', 'Boliviana', 'es', 3, 'fijo_sesion', 10, 'Tendinopatía rotuliana', 'Dolor de rodilla al correr', -30],
    ['Lucía', 'Fernández Arce', 'F', '1979-01-25', 'Boliviana', 'es', 1, 'porcentaje', 10, 'Postoperatorio de LCA', 'Rehabilitación de rodilla operada', -55],
    ['Teodoro', 'Villca Choque', 'M', '1950-12-12', 'Boliviana', 'es', null, 'ninguna', 0, 'Gonartrosis bilateral', 'Dolor de rodillas al caminar', -90],
    ['Valentina', 'Soria Prado', 'F', '2019-04-18', 'Boliviana', 'es', 2, 'porcentaje', 20, 'Retraso del desarrollo motor', 'Estimulación temprana', -60],
    ['Camila', 'Duarte', 'F', '1993-06-07', 'Brasileña', 'pt', null, 'ninguna', 0, 'Fascitis plantar', 'Dolor en el talón', -8],
    ['Jorge', 'Ayala Torrico', 'M', '1975-08-21', 'Boliviana', 'es', 1, 'porcentaje', 10, 'Hombro doloroso (manguito rotador)', 'Dolor de hombro derecho', -25],
    ['Sofía', 'Calvimontes Ríos', 'F', '1988-02-11', 'Boliviana', 'es', null, 'ninguna', 0, 'Diástasis abdominal postparto', 'Piso pélvico postparto', -35],
    ['Pedro', 'Linares Cruz', 'M', '1966-10-03', 'Boliviana', 'es', 3, 'fijo_sesion', 10, 'Lumbociatalgia', 'Dolor lumbar irradiado a pierna', -5],
  ];
  const tecn = [['Electroterapia (TENS / EMS / Interferencial)', 'Terapia manual / movilizaciones', 'Ejercicio terapéutico'],
    ['Neurorehabilitación', 'Ejercicio terapéutico', 'Reeducación postural'], ['Crioterapia (frío)', 'Kinesiotape / vendaje', 'Ejercicio terapéutico'],
    ['Termoterapia (calor)', 'Masoterapia', 'Reeducación postural'], ['Onda de choque', 'Ejercicio terapéutico'], ['Ejercicio terapéutico', 'Electroterapia (TENS / EMS / Interferencial)', 'Crioterapia (frío)'],
    ['Termoterapia (calor)', 'Ultrasonido terapéutico', 'Ejercicio terapéutico'], ['Estimulación temprana (pediatría)'], ['Onda de choque', 'Terapia manual / movilizaciones'],
    ['Láser', 'Ejercicio terapéutico', 'Terapia manual / movilizaciones'], ['Rehabilitación de piso pélvico', 'Ejercicio terapéutico'], ['Electroterapia (TENS / EMS / Interferencial)', 'Quiropraxia / manipulación']];
  let sid = 0, cid = 0, fid = 0, carg = 0, pag = 0;
  const horas = ['08:30', '09:30', '10:30', '15:00', '16:00', '17:00', '18:00', '19:00'];
  P.forEach((x, i) => {
    const id = i + 1; const ini = dia(x[11]);
    const ext = x[4] !== 'Boliviana';
    D.pacientes.push({ id, codigo: 'P-' + String(id).padStart(4, '0'), nombres: x[0], apellidos: x[1], tipo_doc: ext ? 'Pasaporte' : 'CI',
      ci: ext ? 'X' + (4400000 + id * 731) : String(5600000 + id * 913), ci_ext: ext ? '' : 'CH', nacionalidad: x[4], idioma: x[5],
      fecha_nac: x[3], sexo: x[2] === 'F' ? 'Femenino' : 'Masculino', telefono: ext ? '+49 151 000' + id : '7' + String(1000000 + id * 1234).slice(0, 7),
      email: '', ciudad: 'Sucre', direccion: '', alojamiento: ext ? 'Hostal en el centro histórico' : '', seguro: ext ? 'Seguro de viaje' : 'Particular',
      referido_por: x[6] ? 'Médico derivante' : (ext ? 'Google / Maps' : 'Recomendación de paciente'), medico_id: x[6], comision_tipo: x[7], comision_valor: x[8],
      observaciones: '', activo: true, creado: ts(ini) });
    fid++;
    const nInd = 10; const hechas = Math.min(nInd, Math.max(2, Math.round(-x[11] / 5)));
    const alta = hechas >= nInd;
    D.fichas.push({ id: fid, paciente_id: id, fecha: ini, profesional_id: i % 4 === 3 ? 2 : 1, motivo: x[10], diagnostico_fisio: x[9],
      estado: alta ? 'Alta' : 'En tratamiento', visible_medico: true, creado: ts(ini),
      datos: { fecha: ini, motivo: x[10], diagnostico_fisio: x[9], eva: 8, sesiones_indicadas: nInd, frecuencia: '3 veces por semana',
        plan_tecnicas: tecn[i], objetivos_corto: 'Disminuir el dolor y la inflamación', objetivos_largo: 'Recuperar la función completa y volver a sus actividades',
        indicaciones_casa: 'Ejercicios de movilidad 2 veces al día, 10 repeticiones. Aplicar frío 15 minutos si hay dolor.' },
      alta: alta ? { alta_fecha: dia(-1), alta_motivo: 'Objetivos cumplidos', eva_final: 1, estado_final: 'Recuperación funcional completa' } : null });
    // cargo de evaluación + pago
    carg++; D.cargos.push({ id: carg, paciente_id: id, fecha: ini, servicio_id: 1, descripcion: 'Consulta / evaluación', cantidad: 1, precio: 100, descuento: 0, total: 100, profesional_id: 1, creado: ts(ini) });
    const pagar = (fecha, monto, concepto, moneda) => {
      pag++; const pac = D.pacientes[i];
      const com = pac.medico_id && pac.comision_tipo === 'porcentaje' ? Math.round(monto * pac.comision_valor) / 100 : 0;
      D.pagos.push({ id: pag, nro_recibo: pag, paciente_id: id, fecha, categoria: 'Consulta / sesión', concepto, monto, metodo: moneda === 'USD' ? 'Efectivo' : ['Efectivo', 'QR', 'Transferencia'][pag % 3],
        moneda: moneda || 'BOB', monto_moneda: moneda === 'USD' ? Math.round(monto / 6.96 * 100) / 100 : null, comprobante: '', profesional_id: 1,
        medico_id: com ? pac.medico_id : null, comision_monto: com, usuario: 'secretaria', creado: ts(fecha) });
    };
    pagar(ini, 100, 'Consulta / evaluación', ext ? 'USD' : null);
    let eva = 8;
    const paso = Math.max(1, Math.floor(-x[11] / hechas));
    for (let s = 1; s <= hechas; s++) {
      const f = dia(x[11] + s * paso); if (f > dia(0)) break;
      sid++; const antes = eva; eva = Math.max(0, eva - (s % 2 ? 1 : 0)); const despues = Math.max(0, antes - 2);
      const pac = D.pacientes[i];
      D.sesiones.push({ id: sid, paciente_id: id, ficha_id: fid, fecha: f, hora: horas[(i + s) % horas.length], profesional_id: i % 4 === 3 ? 2 : 1, numero: s,
        eva_antes: antes, eva_despues: despues, nota_paciente: s % 3 === 0 ? 'Continúe con los ejercicios en casa; aumente a 15 repeticiones.' : '',
        medico_id: pac.medico_id, comision_monto: pac.comision_tipo === 'fijo_sesion' ? pac.comision_valor : 0, creado: ts(f),
        datos: { subjetivo: s === 1 ? 'Refiere dolor intenso' : 'Refiere mejoría progresiva', tecnicas: tecn[i], tratamiento: 'Según plan',
          evolucion: s < 3 ? 'Buena tolerancia al tratamiento' : 'Disminución del dolor y mejor rango de movimiento', plan: 'Continuar y progresar ejercicios' } });
      carg++; D.cargos.push({ id: carg, paciente_id: id, fecha: f, servicio_id: 2, descripcion: 'Sesión de fisioterapia', cantidad: 1, precio: 80, descuento: 0, total: 80, profesional_id: 1, sesion_id: sid, creado: ts(f) });
      if (!(i % 5 === 1 && s > hechas - 2)) pagar(f, 80, 'Sesión de fisioterapia N° ' + s, ext ? 'USD' : null);
      cid++; D.citas.push({ id: cid, paciente_id: id, paciente_nombre: x[0] + ' ' + x[1], telefono: '', fecha: f, hora: horas[(i + s) % horas.length], duracion: 60,
        profesional_id: 1, servicio_id: 2, lugar: 'Consultorio', motivo: 'Sesión', estado: 'Atendida', origen: 'manual', creado: ts(f) });
    }
    if (i === 1) { cid++; D.citas.push({ id: cid, paciente_id: id, paciente_nombre: x[0] + ' ' + x[1], fecha: dia(-3), hora: '10:30', duracion: 60, profesional_id: 1, servicio_id: 2, lugar: 'Consultorio', motivo: 'Sesión', estado: 'No asistió', origen: 'manual', creado: ts(dia(-4)) }); }
    if (!alta) {
      for (let k = 0; k < 2; k++) {
        cid++; const f = habil(k * 2 + 1 + (i % 3)); D.citas.push({ id: cid, paciente_id: id, paciente_nombre: x[0] + ' ' + x[1], telefono: '', fecha: f,
          hora: horas[(i * 3 + k) % horas.length], duracion: 60, profesional_id: i % 4 === 3 ? 2 : 1, servicio_id: 2, lugar: i === 6 ? 'Domicilio' : 'Consultorio',
          direccion: i === 6 ? 'Barrio Petrolero' : '', motivo: 'Sesión', estado: k === 0 && i % 2 ? 'Confirmada' : 'Programada', origen: 'manual', creado: ts(dia(-1)) });
      }
    }
  });
  // egresos de los últimos 6 meses
  let eg = 0;
  for (let m = 0; m < 6; m++) {
    const d = new Date(hoy); d.setDate(1); d.setMonth(d.getMonth() - m); const f = iso(d).slice(0, 8);
    for (const [cat, desc, monto] of [['Alquiler', 'Alquiler del consultorio', 1800], ['Servicios básicos (luz, agua, internet)', 'Luz, agua e internet', 320],
      ['Insumos y materiales', 'Gel, electrodos, kinesiotape', 280 + m * 15], ['Publicidad y marketing', 'Publicidad en Facebook/TikTok', 150]]) {
      eg++; D.egresos.push({ id: eg, fecha: f + '05', categoria: cat, descripcion: desc, proveedor: '', monto, metodo: 'Transferencia', comprobante: '', usuario: 'contable', creado: ts(f + '05') });
    }
    // ingresos históricos adicionales para el gráfico
    if (m > 1) for (let k = 0; k < 18 + m * 2; k++) { pag++; D.pagos.push({ id: pag, nro_recibo: pag, paciente_id: null, fecha: f + String(3 + k % 24).padStart(2, '0'), categoria: 'Consulta / sesión', concepto: 'Sesiones (histórico)', monto: 80, metodo: 'Efectivo', moneda: 'BOB', comision_monto: 0, usuario: 'secretaria', creado: ts(f + '10') }); }
  }
  D.liquidaciones.push({ id: 1, medico_id: 1, fecha: dia(-15), monto: 50, periodo: 'Mes anterior', metodo: 'Transferencia', nota: 'Pago de comisiones', usuario: 'contable', creado: ts(dia(-15)) });
  D.solicitudes.push(
    { id: 1, tipo: 'cita_web', nombre: 'Lucas Martin', telefono: '+33 6 12 00 00 00', email: 'lucas@example.com', pais: 'Francia', idioma: 'en', motivo: 'Back pain after long bus trip', preferencia_fecha: habil(1), preferencia_hora: 'Mañana', lugar: 'Consultorio', estado: 'Nueva', creado: new Date().toISOString() },
    { id: 2, tipo: 'derivacion', nombre: 'Ramiro Cuéllar', telefono: '71234567', motivo: 'Post fractura de radio distal, retiro de yeso', medico_id: 1, lugar: 'Consultorio', estado: 'Nueva', creado: new Date().toISOString() },
  );
  D.cierres.push({ id: 1, fecha: habil(6), hasta: null, motivo: 'Capacitación del equipo: no habrá atención', publico: true, creado: new Date().toISOString() });
  // usuarios demo
  const U = [['admin', 'admin123', 'Administrador', 'admin', { profesional_id: 1 }], ['secretaria', 'demo123', 'Secretaria (demo)', 'secretaria', {}],
    ['contable', 'demo123', 'Contador (demo)', 'contable', {}], ['fisio', 'demo123', 'Lic. Ana Quiroga (demo)', 'fisioterapeuta', { profesional_id: 2 }],
    ['medico', 'demo123', 'Dr. Marco Salazar (demo)', 'medico', { medico_id: 1 }], ['paciente', 'demo123', 'Gian Carlos Gutiérrez', 'paciente', { paciente_id: 1 }]];
  U.forEach(([u, c, n, r, x], k) => {
    const id = 'u-demo-' + k;
    D.auth.push({ id, email: u + '@fisiomet.app', clave: c });
    D.perfiles.push({ id, usuario: u, nombre: n, rol: r, modulos: null, profesional_id: null, medico_id: null, paciente_id: null, activo: true, idioma: 'es', creado: new Date().toISOString(), ...x });
  });
  const n = (uid, t, c, tipo, h) => { D._seq.notificaciones++; D.notificaciones.push({ id: D._seq.notificaciones, user_id: uid, titulo: t, cuerpo: c, tipo, enlace: '', leida: false, creado: new Date(Date.now() - h * 36e5).toISOString() }); };
  n('u-demo-5', 'Recordatorio de cita', 'Le esperamos en su próxima sesión. Traiga ropa cómoda.', 'cita', 3);
  n('u-demo-5', 'Aviso de Fisiomet', 'El ' + habil(6).split('-').reverse().join('/') + ' no habrá atención por capacitación del equipo.', 'aviso', 20);
  n('u-demo-4', 'Su paciente asistió a terapia', 'Gian Carlos Gutiérrez Flores realizó su sesión · Dolor (EVA) 4 → 2', 'sesion', 26);
  n('u-demo-0', 'Nueva solicitud web', 'Lucas Martin (Francia) pidió una cita', 'aviso', 1);
  n('u-demo-1', 'Nueva solicitud web', 'Lucas Martin (Francia) pidió una cita', 'aviso', 1);
  for (const t of Object.keys(D)) if (Array.isArray(D[t])) D._seq[t] = D[t].reduce((m, x) => Math.max(m, typeof x.id === 'number' ? x.id : 0), 0);
  D._seq.recibo = pag;
  return D;
}
