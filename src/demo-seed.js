// Datos sintéticos de demostración. Se cargan desde un acceso oculto que pide
// clave y usan la misma API que la interfaz, de modo que pasan por las
// validaciones de catálogos, folios, SLA e historial.
import { isCrmProfile } from './module-config.js';
import {
  SCHEMA_VERSION,
  getStoredSchemaVersion,
  isWriteBlocked,
  loadEntities,
  loadDocuments,
  loadTickets,
  loadContacts,
  loadActivities,
  addEntity,
  addContact,
  addDocument,
  updateDocument,
  addActivity,
  addTicket,
  changeTicketStatus,
  resolveTicket,
  closeTicket,
  completeActivityById,
  clearAll
} from './storage.js';

const HOUR = 60 * 60 * 1000;

/**
 * Clave del acceso oculto a la demo. Al vivir en el cliente no es seguridad
 * real: solo evita que la demo se cargue por accidente durante una clase.
 */
export const DEMO_ACCESS_KEY = 'admin123';

export function isDemoKeyValid(value) {
  return String(value || '').trim() === DEMO_ACCESS_KEY;
}

function localDate(offsetDays = 0) {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function advanceOpportunity(id, stages, extra = {}) {
  for (const stage of stages) updateDocument(id, { status: stage, ...extra });
}

function warn(error) {
  if (typeof console !== 'undefined' && typeof console.warn === 'function') {
    console.warn('[demo] No se pudieron cargar los datos de demostración:', error);
  }
}

/**
 * Crea el conjunto de demostración: tres clientes, cuatro contactos, tres
 * oportunidades en etapas distintas, cuatro actividades y seis tickets que
 * reproducen la muestra de control de `specs/004-ticket-postventa/quickstart.md`
 * (3 abiertos, 1 vencido, 80 h de resolución, 66,7 % de SLA y CSAT 4,0).
 */
export function seedDemoData() {
  const now = Date.now();
  const ago = (hours) => new Date(now - hours * HOUR).toISOString();

  // --- Clientes y contactos -------------------------------------------------
  const minera = addEntity({
    name: 'Minera Biobío SpA',
    code: 'CLI-DEMO-001',
    category: 'Activo',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Referido',
    email: 'compras@minerabiobio.cl',
    phone: '+56 41 255 1000',
    address: 'Camino a Coronel km 12, Concepción',
    targetDate: localDate(3),
    description: 'Faena minera con equipos de aire comprimido y bombas industriales.'
  });
  const ana = addContact({
    entityId: minera.entity_id,
    name: 'Ana Pérez',
    role: 'Jefa de Compras',
    email: 'ana.perez@minerabiobio.cl',
    phone: '+56 9 5555 1001',
    isPrimary: true
  });
  addContact({
    entityId: minera.entity_id,
    name: 'Diego Muñoz',
    role: 'Supervisor de Mantención',
    email: 'diego.munoz@minerabiobio.cl',
    phone: '+56 9 5555 1002'
  });

  const agro = addEntity({
    name: 'Agroindustrial Los Ríos Ltda.',
    code: 'CLI-DEMO-002',
    category: 'Activo',
    accountOwner: 'Ejecutivo B',
    acquisitionSource: 'Sitio web',
    email: 'operaciones@agrolosrios.cl',
    phone: '+56 63 222 4400',
    address: 'Ruta 5 Sur km 780, Los Lagos',
    targetDate: localDate(7),
    description: 'Planta procesadora de granos con bombas y paneles de control.'
  });
  const tomas = addContact({
    entityId: agro.entity_id,
    name: 'Tomás Rivas',
    role: 'Gerente de Operaciones',
    email: 'tomas.rivas@agrolosrios.cl',
    phone: '+56 9 5555 2001',
    isPrimary: true
  });

  const andes = addEntity({
    name: 'Constructora Andes S.A.',
    code: 'CLI-DEMO-003',
    category: 'Prospecto',
    accountOwner: 'Ejecutivo A',
    acquisitionSource: 'Contacto directo',
    email: 'proyectos@constructoraandes.cl',
    phone: '+56 41 288 3000',
    address: 'Av. Alemana 1234, Temuco',
    targetDate: localDate(-1),
    description: 'Obras civiles que requieren generadores y mantención preventiva.'
  });
  const camila = addContact({
    entityId: andes.entity_id,
    name: 'Camila Soto',
    role: 'Jefa de Proyectos',
    email: 'camila.soto@constructoraandes.cl',
    phone: '+56 9 5555 3001',
    isPrimary: true
  });

  // --- Oportunidades --------------------------------------------------------
  const compresor = addDocument({
    entityId: minera.entity_id,
    contactId: ana.id,
    folio: 3001,
    opportunityTitle: 'Adquisición de compresor industrial',
    opportunityOwner: 'Ejecutivo A',
    totalAmount: 8_500_000,
    startDate: localDate(-27),
    endDate: localDate(1),
    notes: 'Compresor de tornillo 75 kW para la planta de chancado.'
  });
  advanceOpportunity(compresor.id, ['Contactada', 'Propuesta', 'Negociación']);

  const bombas = addDocument({
    entityId: agro.entity_id,
    contactId: tomas.id,
    folio: 3002,
    opportunityTitle: 'Renovación de flota de bombas hidráulicas',
    opportunityOwner: 'Ejecutivo B',
    totalAmount: 12_400_000,
    startDate: localDate(-60),
    endDate: localDate(-5),
    notes: 'Reemplazo de tres bombas centrífugas de la línea de proceso.'
  });
  advanceOpportunity(bombas.id, ['Contactada', 'Propuesta', 'Negociación', 'Ganada']);

  const generadores = addDocument({
    entityId: andes.entity_id,
    contactId: camila.id,
    folio: 3003,
    opportunityTitle: 'Mantención anual de generadores',
    opportunityOwner: 'Ejecutivo A',
    totalAmount: 3_200_000,
    startDate: localDate(-45),
    endDate: localDate(-10),
    notes: 'Contrato de mantención preventiva para dos generadores diésel.'
  });
  advanceOpportunity(generadores.id, ['Contactada', 'Perdida'], { lossReason: 'Presupuesto insuficiente' });

  // --- Actividades ----------------------------------------------------------
  addActivity({
    entityId: minera.entity_id,
    type: 'llamada',
    subject: 'Confirmar visita técnica a faena',
    dueDate: localDate(-1),
    owner: 'Ejecutivo A',
    contactId: ana.id,
    documentId: compresor.id,
    notes: 'Coordinar acceso y permisos de seguridad.'
  });
  addActivity({
    entityId: minera.entity_id,
    type: 'correo',
    subject: 'Enviar propuesta actualizada del compresor',
    dueDate: localDate(2),
    owner: 'Ejecutivo A',
    contactId: ana.id,
    documentId: compresor.id,
    notes: 'Incluir plazo de entrega y garantía extendida.'
  });
  const reunion = addActivity({
    entityId: agro.entity_id,
    type: 'reunion',
    subject: 'Reunión de cierre con operaciones',
    dueDate: localDate(-3),
    owner: 'Ejecutivo B',
    contactId: tomas.id,
    documentId: bombas.id,
    notes: 'Revisar condiciones de instalación.'
  });
  completeActivityById(reunion.id);
  addActivity({
    entityId: andes.entity_id,
    type: 'nota',
    subject: 'Registrar motivo de pérdida',
    owner: 'Ejecutivo A',
    contactId: camila.id,
    documentId: generadores.id,
    notes: 'El cliente priorizó un proveedor con menor precio.'
  });

  // --- Tickets A–F (muestra de control del panel) ---------------------------
  addTicket(
    {
      entityId: minera.entity_id,
      contactId: ana.id,
      documentId: compresor.id,
      subject: 'Compresor industrial no enciende',
      description:
        'El equipo queda sin respuesta al presionar el arranque. Se revisó la alimentación eléctrica sin éxito.',
      productName: 'Compresor de tornillo 75 kW',
      equipmentReference: 'CMP-2021-045',
      warrantyEndsAt: localDate(120),
      priority: 'Alta',
      reason: 'soporte',
      channel: 'Teléfono',
      assignee: 'Técnico A',
      team: 'Soporte técnico',
      requesterName: ana.name,
      requesterEmail: ana.email,
      requesterPhone: ana.phone
    },
    { createdAt: ago(2), now: ago(2) }
  );

  const ticketB = addTicket(
    {
      entityId: agro.entity_id,
      contactId: tomas.id,
      documentId: bombas.id,
      subject: 'Fuga de aceite en bomba hidráulica',
      description: 'Se detecta pérdida de aceite en el sello mecánico durante el turno de noche.',
      productName: 'Bomba hidráulica HP-200',
      equipmentReference: 'BOM-2020-112',
      warrantyEndsAt: localDate(-30),
      priority: 'Media',
      reason: 'soporte',
      channel: 'WhatsApp',
      assignee: 'Técnico B',
      team: 'Terreno',
      requesterName: tomas.name,
      requesterEmail: tomas.email,
      requesterPhone: tomas.phone
    },
    { createdAt: ago(60), now: ago(60) }
  );
  changeTicketStatus(ticketB.id, 'En proceso', { now: ago(58) });

  const ticketC = addTicket(
    {
      entityId: andes.entity_id,
      contactId: camila.id,
      documentId: generadores.id,
      subject: 'Generador se detiene a los 10 minutos',
      description: 'El generador arranca, pero se apaga solo a los pocos minutos de operación continua.',
      productName: 'Generador diésel 60 kVA',
      equipmentReference: 'GEN-2019-008',
      warrantyEndsAt: localDate(30),
      priority: 'Alta',
      reason: 'reclamo',
      channel: 'Correo',
      assignee: 'Técnico C',
      team: 'Repuestos',
      requesterName: camila.name,
      requesterEmail: camila.email,
      requesterPhone: camila.phone
    },
    { createdAt: ago(30), now: ago(30) }
  );
  changeTicketStatus(ticketC.id, 'En proceso', { now: ago(28) });
  changeTicketStatus(ticketC.id, 'En espera', { now: ago(6), note: 'Repuesto solicitado al proveedor.' });

  const ticketD = addTicket(
    {
      entityId: minera.entity_id,
      contactId: ana.id,
      documentId: compresor.id,
      subject: 'Ruido en rodamiento del compresor',
      description: 'Vibración y ruido metálico en el rodamiento del eje principal.',
      productName: 'Rodamiento SKF 6312',
      equipmentReference: 'CMP-2021-045',
      warrantyEndsAt: localDate(100),
      priority: 'Baja',
      reason: 'soporte',
      channel: 'Portal',
      assignee: 'Técnico A',
      team: 'Soporte técnico',
      requesterName: ana.name,
      requesterEmail: ana.email,
      requesterPhone: ana.phone
    },
    { createdAt: ago(200), now: ago(200) }
  );
  changeTicketStatus(ticketD.id, 'En proceso', { now: ago(195) });
  resolveTicket(ticketD.id, 'Se reemplazó el rodamiento y se alineó el eje principal.', {
    now: ago(100),
    satisfactionScore: 5,
    satisfactionComment: 'Servicio rápido y claro.'
  });

  const ticketE = addTicket(
    {
      entityId: agro.entity_id,
      contactId: tomas.id,
      documentId: bombas.id,
      subject: 'Panel de control sin respuesta',
      description: 'La pantalla HMI no responde y la bomba queda detenida al reiniciar la línea.',
      productName: 'Panel HMI 7 pulgadas',
      equipmentReference: 'HMI-2022-014',
      warrantyEndsAt: localDate(-10),
      priority: 'Media',
      reason: 'consulta',
      channel: 'Teléfono',
      assignee: 'Técnico B',
      team: 'Soporte técnico',
      requesterName: tomas.name,
      requesterEmail: tomas.email,
      requesterPhone: tomas.phone
    },
    { createdAt: ago(100), now: ago(100) }
  );
  changeTicketStatus(ticketE.id, 'En proceso', { now: ago(98) });
  resolveTicket(ticketE.id, 'Se reconfiguró el panel y se actualizó el firmware.', {
    now: ago(10),
    satisfactionScore: 3,
    satisfactionComment: 'La solución funcionó, pero demoró más de lo esperado.'
  });

  const ticketF = addTicket(
    {
      entityId: andes.entity_id,
      contactId: camila.id,
      documentId: generadores.id,
      subject: 'Solicitud de repuesto menor',
      description: 'Se requiere un filtro de aire de reemplazo para la mantención programada.',
      productName: 'Filtro de aire',
      equipmentReference: 'GEN-2019-008',
      warrantyEndsAt: localDate(-60),
      priority: 'Baja',
      reason: 'consulta',
      channel: 'Presencial',
      assignee: 'Técnico C',
      team: 'Repuestos',
      requesterName: camila.name,
      requesterEmail: camila.email,
      requesterPhone: camila.phone
    },
    { createdAt: ago(300), now: ago(300) }
  );
  changeTicketStatus(ticketF.id, 'En proceso', { now: ago(295) });
  resolveTicket(ticketF.id, 'Se entregó y montó el repuesto solicitado.', {
    now: ago(250),
    satisfactionScore: 4,
    satisfactionComment: 'Quedó operativo; se agradece la visita.'
  });
  closeTicket(ticketF.id, { now: ago(248) });
}

/** Siembra solo con almacenamiento vacío, esquema vigente y perfil CRM. */
export function seedDemoIfEmpty() {
  try {
    if (!isCrmProfile()) return false;
    if (getStoredSchemaVersion() !== SCHEMA_VERSION) return false;
    if (isWriteBlocked()) return false;
    const hasData = [loadEntities(), loadDocuments(), loadTickets(), loadContacts(), loadActivities()].some(
      (rows) => rows.length > 0
    );
    if (hasData) return false;
    seedDemoData();
    return true;
  } catch (error) {
    warn(error);
    return false;
  }
}

/** `reset: true` borra y vuelve a sembrar; útil para ensayar la presentación. */
export function seedDemo({ reset = false } = {}) {
  try {
    if (!reset) return seedDemoIfEmpty();
    if (!isCrmProfile()) return false;
    if (getStoredSchemaVersion() !== SCHEMA_VERSION) return false;
    if (isWriteBlocked()) return false;
    clearAll();
    seedDemoData();
    return true;
  } catch (error) {
    warn(error);
    return false;
  }
}
