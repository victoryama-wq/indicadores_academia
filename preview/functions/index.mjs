import { accessDirectory } from './directory.mjs';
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
const assignments = defineString('VISTA_AMBITOS', { default: '{}' });
const batchStore = firestoreBatchStore(getFirestore());
export const vistaAcademia = onRequest(
  { maxInstances: 2, timeoutSeconds: 120, secrets: [token] },
  previewGateway({
    auth: getAuth(),
    registry: accessDirectory(getFirestore()),
    batchStore,
    cutStore: academicCuts(getFirestore(), batchStore),
    identifyStudent: (batch, registration) => createHmac('sha256', token.value())
      .update(JSON.stringify(['academia-reportes-p02', batch, registration])).digest('hex'),
    catalogReader: () => moodleReader(token.value()),
    readReport: () =>
      readUnitReport(moodleReader(token.value()), (id) => batchStore.offering('p01', id)),
    readPilot: () => readPilot(moodleReader(token.value())),
    readUnitActivity: kind => moodleReader(token.value()).unitActivity(kind),
    origin: () => origin.value(),
    assignments: () => JSON.parse(assignments.value()),
    systemsUid: () => uid.value(),
    directory: fileURLToPath(new URL('./app/browser/', import.meta.url)),
  }),
);
