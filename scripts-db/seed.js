// Seed de Firestore: 2 usuarios de prueba y 30 tareas entre ambos.
// Idempotente: los usuarios usan id = sub y las tareas se reconocen por (userId, titulo),
// así que correrlo varias veces actualiza los mismos documentos sin duplicar.
//
// Emulador: FIRESTORE_EMULATOR_HOST=localhost:8085 node seed.js   (proyecto demo-gapsi)
// GCP:      GCP_PROJECT_ID=<proyecto> node seed.js                 (Application Default Credentials)
'use strict';

const { initializeApp } = require('firebase-admin/app');
const { getFirestore, Timestamp } = require('firebase-admin/firestore');

const emulatorHost = process.env.FIRESTORE_EMULATOR_HOST;
// En el emulador el proyecto por defecto es demo-gapsi; contra GCP es obligatorio indicarlo.
const projectId = process.env.GCP_PROJECT_ID || (emulatorHost ? 'demo-gapsi' : undefined);
if (!projectId) {
  console.error('Falta GCP_PROJECT_ID (o FIRESTORE_EMULATOR_HOST para usar el emulador).');
  process.exit(1);
}

// Usuarios de prueba: el id es el `sub` de Google (AD-10). Se puede usar un sub real por env.
const USERS = [
  {
    id: process.env.SEED_USER_ID || 'seed-user-1',
    nombre: 'Usuario de Prueba Uno',
    email: 'prueba1@example.com',
    foto: '',
    tareas: 20, // más de 1 página (limit 10) para probar el scroll infinito
  },
  {
    id: process.env.SEED_USER_ID_2 || 'seed-user-2',
    nombre: 'Usuario de Prueba Dos',
    email: 'prueba2@example.com',
    foto: '',
    tareas: 10,
  },
];

const TITULOS = [
  'Revisar correo', 'Preparar reporte semanal', 'Llamar al proveedor', 'Actualizar inventario',
  'Pagar servicios', 'Planear sprint', 'Revisar pull requests', 'Comprar despensa',
  'Agendar cita médica', 'Respaldar laptop', 'Leer documentación de Firestore', 'Escribir pruebas',
  'Organizar escritorio', 'Renovar licencia', 'Enviar factura', 'Preparar presentación',
  'Hacer ejercicio', 'Estudiar Go', 'Configurar CI', 'Revisar presupuesto',
];

// Fecha base fija: el seed produce siempre los mismos creadoEn (escalonados cada 3 horas).
const BASE = Date.UTC(2026, 11, 1, 15, 0, 0);
const HORA = 60 * 60 * 1000;

function tareasDe(user, offset) {
  return Array.from({ length: user.tareas }, (_, i) => ({
    titulo: `${TITULOS[i % TITULOS.length]} #${i + 1}`,
    descripcion: `Tarea de ejemplo ${i + 1} de ${user.nombre}.`,
    completada: i % 3 === 0, // aprox. un tercio completadas
    eliminada: i === 4, // una eliminada por usuario (borrado lógico, INV-7)
    userId: user.id,
    creadoEn: Timestamp.fromMillis(BASE + (offset + i) * 3 * HORA),
  }));
}

async function main() {
  initializeApp({ projectId });
  const db = getFirestore();
  console.log(`Seed en ${emulatorHost ? `emulador ${emulatorHost}` : 'GCP'} (proyecto ${projectId})`);

  const batch = db.batch();
  let offset = 0;
  for (const user of USERS) {
    // Usuario: set con merge para no pisar ultimoAcceso real si ya existe.
    const userRef = db.collection('users').doc(user.id);
    const userSnap = await userRef.get();
    batch.set(userRef, {
      nombre: user.nombre,
      email: user.email,
      foto: user.foto,
      creadoEn: userSnap.exists ? userSnap.get('creadoEn') : Timestamp.fromMillis(BASE),
      ultimoAcceso: userSnap.exists ? userSnap.get('ultimoAcceso') : Timestamp.fromMillis(BASE),
    }, { merge: true });

    // Tareas existentes del usuario indexadas por título, para reutilizar su id.
    const existentes = await db.collection('tasks').where('userId', '==', user.id).get();
    const porTitulo = new Map(existentes.docs.map((d) => [d.get('titulo'), d.ref]));

    for (const tarea of tareasDe(user, offset)) {
      const ref = porTitulo.get(tarea.titulo) || db.collection('tasks').doc(); // id generado por Firestore
      batch.set(ref, tarea);
    }
    offset += user.tareas;
  }
  await batch.commit();

  // Verificación: conteos y la consulta del listado (AD-8) para el primer usuario.
  const seedIds = USERS.map((u) => u.id);
  const tasks = await db.collection('tasks').where('userId', 'in', seedIds).count().get();
  const users = await db.collection('users').where('__name__', 'in', seedIds.map((id) => db.doc(`users/${id}`))).count().get();
  console.log(`tasks de los usuarios de prueba: ${tasks.data().count}`);
  console.log(`users de prueba: ${users.data().count}`);
  for (const user of USERS) {
    const base = db.collection('tasks').where('userId', '==', user.id);
    const [eliminadas, completadas, pagina] = await Promise.all([
      base.where('eliminada', '==', true).count().get(),
      base.where('completada', '==', true).count().get(),
      base.where('eliminada', '==', false).orderBy('creadoEn', 'desc').limit(10).get(),
    ]);
    console.log(`  ${user.id}: eliminadas=${eliminadas.data().count} completadas=${completadas.data().count} ` +
      `primera página=${pagina.size} (más reciente: ${pagina.docs[0]?.get('creadoEn').toDate().toISOString()})`);
  }
}

main().catch((err) => {
  console.error('Error en el seed:', err);
  process.exit(1);
});
