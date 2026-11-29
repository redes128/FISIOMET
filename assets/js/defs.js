// Formularios clínicos y administrativos (Bolivia). Para agregar un campo basta con agregarlo aquí.
const F = (n, l, t = 'text', o = null, extra = {}) => ({ n, l, t, o, ...extra });
const R = { req: true };

export const EXPEDIDO = ['', 'CH', 'LP', 'CB', 'SC', 'OR', 'PT', 'TJ', 'BE', 'PD'];
export const TIPO_DOC = ['CI', 'Pasaporte', 'DNI / Cédula extranjera', 'Otro'];
export const SEXO = ['', 'Femenino', 'Masculino'];
export const ESTADO_CIVIL = ['', 'Soltero/a', 'Casado/a', 'Concubino/a', 'Divorciado/a', 'Viudo/a'];
export const IDIOMAS = [['es', 'Español'], ['en', 'English'], ['pt', 'Português'], ['fr', 'Français'], ['de', 'Deutsch']];
export const SEGUROS = ['Particular', 'CNS', 'Caja Petrolera', 'CSBP (Banca Privada)', 'COSSMIL', 'Caja Bancaria Estatal', 'Caja de Caminos', 'SUS',
  'Seguro privado', 'Seguro de viaje (extranjero)', 'Otro'];
export const REFERIDO = ['', 'Médico derivante', 'Recomendación de paciente', 'WhatsApp', 'Facebook / Instagram', 'TikTok', 'Google / Maps',
  'Página web', 'Hotel / hostal / escuela de idiomas', 'Paso por el consultorio', 'Otro'];
export const LUGARES = ['Consultorio', 'Domicilio', 'Hospital', 'Clínica', 'Hotel'];
export const ESTADOS_CITA = ['Programada', 'Confirmada', 'Atendida', 'No asistió', 'Cancelada'];
export const METODOS_PAGO = ['Efectivo', 'QR', 'Transferencia', 'Tarjeta'];
export const MONEDAS = [['BOB', 'Bolivianos (Bs)'], ['USD', 'Dólares (USD)'], ['EUR', 'Euros (EUR)'], ['BRL', 'Reales (BRL)'], ['ARS', 'Pesos argentinos'], ['PEN', 'Soles'], ['CLP', 'Pesos chilenos']];
export const CATEGORIAS_INGRESO = ['Consulta / sesión', 'Paquete de sesiones', 'Atención a domicilio', 'Venta de insumos', 'Otro ingreso'];
export const CATEGORIAS_EGRESO = ['Alquiler', 'Servicios básicos (luz, agua, internet)', 'Insumos y materiales', 'Equipos y mantenimiento', 'Sueldos y honorarios',
  'Pago a profesionales', 'Comisiones a médicos', 'Impuestos', 'Publicidad y marketing', 'Transporte / domicilios', 'Capacitación', 'Otros gastos'];
export const COMISION_TIPOS = [['ninguna', 'Sin comisión'], ['porcentaje', 'Porcentaje de lo que paga el paciente'], ['fijo_sesion', 'Monto fijo por sesión (Bs)']];
export const TIPOS_ARCHIVO = ['Resonancia magnética', 'Radiografía', 'Tomografía', 'Ecografía', 'Electromiografía', 'Laboratorio', 'Orden / derivación médica',
  'Informe médico', 'Consentimiento firmado', 'Foto postural / clínica', 'Video de evaluación', 'Otro'];
export const MECANISMO = ['', 'Traumático (golpe, caída, accidente)', 'Esfuerzo / sobrecarga', 'Deportivo', 'Postural', 'Postquirúrgico', 'Degenerativo', 'Neurológico', 'Sin causa aparente', 'Otro'];
export const TIPO_DOLOR = ['', 'Punzante', 'Quemante', 'Sordo', 'Opresivo', 'Eléctrico / irradiado', 'Pulsátil', 'Calambre', 'Sin dolor'];
export const HORARIO_DOLOR = ['', 'Constante', 'Intermitente', 'Al movimiento', 'En reposo', 'Matutino (rigidez)', 'Nocturno'];
export const PRONOSTICO = ['', 'Bueno', 'Favorable con tratamiento', 'Reservado', 'Malo'];
export const ESPECIALIDAD = ['', 'Traumatología / ortopedia', 'Deportiva', 'Neurología', 'Pediatría', 'Geriatría', 'Respiratoria / neumología',
  'Uroginecología / piso pélvico', 'Estética / dermatofuncional', 'Quiropraxia', 'Medicina tradicional china', 'Otra'];
export const BANDERAS_ROJAS = ['Pérdida de peso inexplicada', 'Fiebre o malestar general', 'Dolor nocturno intenso que no cede', 'Antecedente de cáncer',
  'Pérdida de control de esfínteres', 'Anestesia en silla de montar', 'Debilidad progresiva en piernas/brazos', 'Trauma mayor reciente', 'Uso prolongado de corticoides'];
export const TECNICAS = ['Electroterapia (TENS / EMS / Interferencial)', 'Ultrasonido terapéutico', 'Magnetoterapia', 'Láser', 'Onda de choque', 'Termoterapia (calor)',
  'Crioterapia (frío)', 'Terapia manual / movilizaciones', 'Quiropraxia / manipulación', 'Masoterapia', 'Punción seca', 'Ejercicio terapéutico', 'Reeducación postural',
  'Kinesiotape / vendaje', 'Hidroterapia', 'Fisioterapia respiratoria', 'Neurorehabilitación', 'Estimulación temprana (pediatría)', 'Rehabilitación de piso pélvico',
  'Acupuntura / MTC', 'Ventosas', 'Drenaje linfático / estética'];
export const MOTIVO_ALTA = ['Objetivos cumplidos', 'Alta voluntaria', 'Abandono del tratamiento', 'Derivación a otro especialista', 'Fallecimiento', 'Otro'];

export const PACIENTE = [
  ['Datos personales', [F('nombres', 'Nombres', 'text', null, R), F('apellidos', 'Apellidos', 'text', null, R),
    F('tipo_doc', 'Documento', 'select', TIPO_DOC), F('ci', 'N° de documento'), F('ci_ext', 'Expedido (CI)', 'select', EXPEDIDO),
    F('nacionalidad', 'Nacionalidad'), F('fecha_nac', 'Fecha de nacimiento', 'date'), F('sexo', 'Sexo', 'select', SEXO),
    F('estado_civil', 'Estado civil', 'select', ESTADO_CIVIL), F('ocupacion', 'Ocupación'), F('idioma', 'Idioma preferido', 'select', IDIOMAS)]],
  ['Contacto', [F('telefono', 'Celular / WhatsApp (con código de país si es extranjero)', 'tel', null, R), F('telefono2', 'Otro teléfono', 'tel'),
    F('email', 'Correo electrónico', 'email'), F('ciudad', 'Ciudad'), F('direccion', 'Dirección', 'text', null, { full: true }),
    F('alojamiento', 'Alojamiento en Sucre (extranjeros: hotel / hostal)'), F('contacto_emerg_nombre', 'Contacto de emergencia (nombre y parentesco)'),
    F('contacto_emerg_tel', 'Teléfono de emergencia', 'tel')]],
  ['Procedencia y derivación', [F('seguro', 'Seguro / procedencia', 'select', SEGUROS), F('referido_por', '¿Cómo nos conoció?', 'select', REFERIDO),
    F('medico_id', 'Médico que lo derivó', 'ref', 'medicos'), F('comision_tipo', 'Comisión al médico', 'select', COMISION_TIPOS),
    F('comision_valor', 'Valor de la comisión (% o Bs por sesión)', 'number', null, { min: 0, ayuda: 'Ej. 10 = 10 %. Se calcula sola en cada pago o sesión.' }),
    F('observaciones', 'Observaciones', 'textarea')]],
];

export const FICHA = [
  ['Datos de la evaluación', [F('fecha', 'Fecha de evaluación', 'date', null, R), F('profesional_id', 'Profesional', 'ref', 'profesionales', R),
    F('especialidad', 'Área / especialidad', 'select', ESPECIALIDAD), F('lugar', 'Lugar de atención', 'select', LUGARES)]],
  ['1. Anamnesis', [F('motivo', 'Motivo de consulta', 'textarea', null, R),
    F('enfermedad_actual', 'Historia de la enfermedad actual (inicio, evolución, tratamientos previos)', 'textarea'),
    F('mecanismo', 'Mecanismo de lesión', 'select', MECANISMO), F('tiempo_evolucion', 'Tiempo de evolución'),
    F('diagnostico_medico', 'Diagnóstico médico', 'text', null, { full: true }),
    F('estudios', 'Estudios complementarios (resonancia, Rx, ecografía: resultados)', 'textarea')]],
  ['2. Antecedentes', [F('ant_patologicos', 'Patológicos (HTA, diabetes, cardiopatías, etc.)', 'textarea'), F('ant_quirurgicos', 'Quirúrgicos', 'textarea'),
    F('ant_traumaticos', 'Traumáticos (fracturas, esguinces, accidentes)', 'textarea'), F('ant_familiares', 'Familiares', 'textarea'),
    F('alergias', 'Alergias'), F('medicacion', 'Medicación actual'), F('ant_gineco', 'Gineco-obstétricos', 'textarea'),
    F('habitos', 'Hábitos (actividad física, deporte, sueño, tabaco, alcohol)', 'textarea'),
    F('banderas_rojas', 'Banderas rojas (si marca alguna: evaluar derivación médica)', 'checks', BANDERAS_ROJAS)]],
  ['3. Dolor', [F('eva', 'EVA inicial (0 = sin dolor, 10 = máximo)', 'eva'), F('dolor_localizacion', 'Localización'),
    F('dolor_tipo', 'Tipo de dolor', 'select', TIPO_DOLOR), F('dolor_horario', 'Comportamiento', 'select', HORARIO_DOLOR),
    F('dolor_irradiacion', 'Irradiación'), F('agravantes', 'Qué lo empeora'), F('atenuantes', 'Qué lo alivia')]],
  ['4. Examen físico', [F('signos_vitales', 'Signos vitales (PA, FC, FR, SatO2, T°)'), F('peso_talla', 'Peso / talla / IMC'),
    F('inspeccion', 'Inspección y postura (alineación, edema, cicatrices)', 'textarea'), F('palpacion', 'Palpación (contracturas, puntos gatillo)', 'textarea'),
    F('rom', 'Rango articular / goniometría', 'textarea'), F('fuerza', 'Fuerza muscular (escala de Daniels 0–5)', 'textarea'),
    F('pruebas_especiales', 'Pruebas especiales (Lasègue, Neer, Lachman, Phalen…) y resultado', 'textarea'),
    F('neurologico', 'Evaluación neurológica (sensibilidad, reflejos, dermatomas)', 'textarea'), F('marcha', 'Marcha y equilibrio', 'textarea'),
    F('funcionalidad', 'Funcionalidad / AVD', 'textarea'), F('escalas', 'Escalas aplicadas (Oswestry, DASH, Barthel, Lysholm…)', 'textarea')]],
  ['5. Diagnóstico y plan', [F('diagnostico_fisio', 'Diagnóstico fisioterapéutico / kinésico (CIF)', 'textarea', null, R),
    F('cie10', 'Código CIE-10 (opcional)'), F('pronostico', 'Pronóstico', 'select', PRONOSTICO),
    F('objetivos_corto', 'Objetivos a corto plazo', 'textarea'), F('objetivos_largo', 'Objetivos a largo plazo', 'textarea'),
    F('plan_tecnicas', 'Técnicas indicadas', 'checks', TECNICAS), F('plan_detalle', 'Detalle del plan de tratamiento', 'textarea'),
    F('sesiones_indicadas', 'N° de sesiones indicadas', 'number', null, { min: 1 }), F('frecuencia', 'Frecuencia (ej. 3 veces por semana)'),
    F('indicaciones_casa', 'Ejercicios e indicaciones para casa (el paciente las ve en su app)', 'textarea'),
    F('consentimiento', 'Consentimiento informado firmado', 'check'), F('visible_medico', 'El médico derivante puede ver el avance', 'check')]],
];

export const ALTA = [['Alta / egreso del paciente', [F('alta_fecha', 'Fecha de alta', 'date', null, R), F('alta_motivo', 'Motivo', 'select', MOTIVO_ALTA),
  F('eva_final', 'EVA final (0–10)', 'eva'), F('sesiones_realizadas', 'Sesiones realizadas', 'number'),
  F('estado_final', 'Estado al alta / resultados obtenidos', 'textarea'), F('recomendaciones', 'Recomendaciones y plan de mantenimiento', 'textarea')]]];

export const SESION = [
  ['Sesión', [F('fecha', 'Fecha', 'date', null, R), F('hora', 'Hora', 'time'), F('profesional_id', 'Profesional', 'ref', 'profesionales', R),
    F('ficha_id', 'Tratamiento', 'ref', 'fichas'), F('numero', 'N° de sesión', 'number', null, { min: 1 })]],
  ['Evolución (SOAP)', [F('eva_antes', 'Dolor ANTES (EVA)', 'eva'), F('eva_despues', 'Dolor DESPUÉS (EVA)', 'eva'),
    F('subjetivo', 'S – Cómo refiere sentirse el paciente', 'textarea'), F('tecnicas', 'Técnicas aplicadas', 'checks', TECNICAS),
    F('tratamiento', 'O – Tratamiento realizado (parámetros, ejercicios, zonas)', 'textarea'), F('evolucion', 'A – Evolución / respuesta (la ve el médico derivante)', 'textarea'),
    F('plan', 'P – Plan para la próxima sesión', 'textarea'), F('nota_paciente', 'Mensaje / ejercicios para el paciente (lo ve en su app)', 'textarea')]],
];
export const COBRO = [['Cobro de esta sesión (opcional)', [F('cobro_servicio_id', 'Servicio a cobrar', 'ref', 'servicios'),
  F('cobro_precio', 'Precio (vacío = precio del servicio)', 'money'), F('cobro_pagado', 'Monto pagado ahora', 'money'),
  F('cobro_metodo', 'Método de pago', 'select', METODOS_PAGO)]]];

export const CITA = [['Cita', [F('paciente_id', 'Paciente registrado', 'paciente'), F('paciente_nombre', 'Nombre (si aún no está registrado)'),
  F('telefono', 'Teléfono', 'tel'), F('fecha', 'Fecha', 'date', null, R), F('hora', 'Hora', 'time', null, R), F('duracion', 'Duración (min)', 'number', null, { min: 15 }),
  F('profesional_id', 'Profesional', 'ref', 'profesionales', R), F('servicio_id', 'Servicio', 'ref', 'servicios'), F('lugar', 'Lugar', 'select', LUGARES),
  F('direccion', 'Dirección (domicilio / hospital / hotel)', 'text', null, { full: true }), F('motivo', 'Motivo', 'text', null, { full: true }),
  F('estado', 'Estado', 'select', ESTADOS_CITA), F('notas', 'Notas internas', 'textarea')]]];

export const CARGO = [['Cargo / servicio prestado', [F('fecha', 'Fecha', 'date', null, R), F('servicio_id', 'Servicio', 'ref', 'servicios'),
  F('descripcion', 'Descripción', 'text', null, { full: true }), F('cantidad', 'Cantidad', 'number', null, { min: 1 }),
  F('precio', 'Precio unitario', 'money', null, R), F('descuento', 'Descuento', 'money'), F('profesional_id', 'Profesional', 'ref', 'profesionales')]]];

export const PAGO = [['Ingreso / pago recibido', [F('fecha', 'Fecha', 'date', null, R), F('paciente_id', 'Paciente (opcional)', 'paciente'),
  F('categoria', 'Categoría', 'select', CATEGORIAS_INGRESO), F('concepto', 'Concepto', 'text', null, R),
  F('monto', 'Monto en bolivianos', 'money', null, R), F('metodo', 'Método de pago', 'select', METODOS_PAGO),
  F('moneda', 'Moneda recibida', 'select', MONEDAS), F('monto_moneda', 'Monto en esa moneda (si no es Bs)', 'number'),
  F('comprobante', 'N° factura / comprobante'), F('profesional_id', 'Profesional que atendió', 'ref', 'profesionales')]]];

export const EGRESO = [['Egreso / gasto', [F('fecha', 'Fecha', 'date', null, R), F('categoria', 'Categoría', 'select', CATEGORIAS_EGRESO),
  F('descripcion', 'Descripción', 'text', null, { ...R, full: true }), F('proveedor', 'Proveedor / a quién se pagó'),
  F('monto', 'Monto', 'money', null, R), F('metodo', 'Método de pago', 'select', METODOS_PAGO), F('comprobante', 'N° factura / comprobante')]]];

export const MEDICO = [['Médico aliado', [F('nombre', 'Nombre completo (ej. Dr. Juan Pérez)', 'text', null, R), F('especialidad', 'Especialidad'),
  F('matricula', 'Matrícula'), F('centro', 'Hospital / clínica / consultorio'), F('telefono', 'Celular', 'tel'), F('email', 'Correo', 'email'),
  F('comision_tipo', 'Comisión por defecto', 'select', COMISION_TIPOS), F('comision_valor', 'Valor (% o Bs por sesión)', 'number', null, { min: 0 }),
  F('notas', 'Notas internas (no las ve el médico)', 'textarea'), F('activo', 'Activo', 'check')]]];

export const LIQUIDACION = [['Pago de comisión al médico', [F('fecha', 'Fecha', 'date', null, R), F('monto', 'Monto pagado', 'money', null, R),
  F('periodo', 'Periodo (ej. Noviembre 2026)'), F('metodo', 'Método', 'select', METODOS_PAGO), F('nota', 'Nota', 'textarea')]]];

export const PROFESIONAL = [['Profesional', [F('nombre', 'Nombre completo (con título)', 'text', null, R), F('profesion', 'Profesión'),
  F('especialidades', 'Especialidades', 'text', null, { full: true }), F('matricula', 'N° de matrícula'), F('ci', 'Carnet de identidad'),
  F('telefono', 'Celular', 'tel'), F('email', 'Correo', 'email'), F('comision_pct', 'Comisión % (si cobra por porcentaje)', 'number'),
  F('color', 'Color en la agenda', 'color'), F('bio', 'Presentación (se muestra en la página web)', 'textarea'), F('activo', 'Activo', 'check')]]];

export const SERVICIO = [['Servicio / tarifa', [F('nombre', 'Nombre del servicio', 'text', null, R), F('nombre_en', 'Nombre en inglés (página web)'),
  F('descripcion', 'Descripción', 'text', null, { full: true }), F('precio', 'Precio (0 = a consultar)', 'money', null, R),
  F('duracion_min', 'Duración (min)', 'number'), F('publico', 'Mostrar en la página web', 'check'), F('activo', 'Activo', 'check')]]];

export const CLINICA = [['Datos del consultorio (salen en la web, recibos e impresiones)', [F('nombre', 'Nombre', 'text', null, R), F('eslogan', 'Eslogan'),
  F('direccion', 'Dirección', 'text', null, { full: true }), F('ciudad', 'Ciudad'), F('telefono', 'Teléfono'), F('whatsapp', 'WhatsApp con código (ej. 59170314588)'),
  F('email', 'Correo', 'email'), F('nit', 'NIT'), F('maps', 'Link de Google Maps', 'url', null, { full: true }),
  F('horario', 'Horario de atención', 'text', null, { full: true }), F('facebook', 'Facebook (link)', 'url'), F('instagram', 'Instagram (link)', 'url'),
  F('tiktok', 'TikTok (link)', 'url'), F('tipo_cambio_usd', 'Tipo de cambio: 1 USD = ? Bs', 'number', null, { ayuda: 'Para mostrar precios en dólares a extranjeros' })]]];

export const CIERRE = [['Día sin atención', [F('fecha', 'Desde', 'date', null, R), F('hasta', 'Hasta (opcional)', 'date'),
  F('motivo', 'Motivo (lo verán los pacientes)', 'text', null, { ...R, full: true }), F('publico', 'Mostrar en la página web y en la app de pacientes', 'check'),
  F('avisar', 'Enviar aviso a los pacientes', 'check'), F('reprogramar', 'Marcar como "Cancelada" las citas de esos días (se les avisa)', 'check')]]];
