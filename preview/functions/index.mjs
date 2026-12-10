import { accessDirectory } from './directory.mjs';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { cycleCatalog } from './cycles.mjs';
import { createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { academicCuts } from './moodle/academic-cuts.mjs';
import { firestoreBatchStore } from './moodle/batch-store.mjs';
import { defineSecret, defineString } from 'firebase-functions/params';
import { onRequest } from 'firebase-functions/v2/https';
import { previewGateway } from './gateway.mjs';
import { moodleReader } from './moodle/reader.mjs';
import { readUnitReport } from './moodle/unit-report.mjs';
import { readPilot } from './moodle/piloto.mjs';

initializeApp();
const token = defineSecret('MOODLE_PILOTO_TOKEN');
const origin = defineString('VISTA_ORIGEN');
const uid = defineString('VISTA_SISTEMAS_UID');
const db = getFirestore();
const cycles = cycleCatalog(db);
const batchStore = firestoreBatchStore(db, cycles.ensure);
const purgeEnabled = defineString('ACADEMIA_DEPURACION', { default: 'desactivada' });
export const depurarCiclosAcademia = onSchedule(
  {
    schedule: '* * * * *',
    timeZone: 'America/Cancun',
    timeoutSeconds: 540,
    maxInstances: 1,
  },
  async () => {
    if (purgeEnabled.value() !== 'activada') return;
    const due = (await cycles.list()).filter(
      (c) => ['closed', 'purging'].includes(c.state) && Date.parse(c.due) <= Date.now(),
    );
    const deadline = Date.now() + 45000;
    const failed = [];
    while (due.length && Date.now() < deadline) {
      const cycle = due.shift();
      try {
        if (!(await cycles.purge(cycle.id, cycle.generation))) {
          const current = await cycles.get(cycle.id);
          if (current?.state === 'purging' && current.generation === cycle.generation)
            due.push(current);
        }
      } catch {
        failed.push(cycle.id);
      }
    }
    if (failed.length) throw new Error('Depuración pendiente en ciclos ' + failed.join(', '));
  },
);
export const vistaAcademia = onRequest(
  { maxInstances: 2, timeoutSeconds: 120, secrets: [token] },
  previewGateway({
    auth: getAuth(),
    registry: accessDirectory(getFirestore()),
    batchStore,
    cycles,
    cutsFor: (cycle) => academicCuts(db, batchStore, cycle, cycles.ensure),
    identifyStudent: (batch, registration) =>
      createHmac('sha256', token.value())
        .update(JSON.stringify(['academia-reportes', batch, registration]))
        .digest('hex'),
    catalogReader: () => moodleReader(token.value()),
    readReport: () =>
      readUnitReport(moodleReader(token.value()), (id) => batchStore.offering('p01', id)),
    readPilot: () => readPilot(moodleReader(token.value())),
    readUnitActivity: (kind) => moodleReader(token.value()).unitActivity(kind),
    origin: () => origin.value(),
    systemsUid: () => uid.value(),
    directory: fileURLToPath(new URL('./app/browser/', import.meta.url)),
  }),
);
