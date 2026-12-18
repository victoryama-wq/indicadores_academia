import assert from 'node:assert/strict';
import { checkCards } from './vista-tarjetas.mjs';
import { checkFilterPanels } from './vista-filtros.mjs';
import { once } from 'node:events';
import { mkdir, readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import test from 'node:test';
import { fileURLToPath } from 'node:url';
import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { readUnitReport } from '../preview/functions/moodle/unit-report.mjs';
import { gradebookFixture, reportFixture } from './fixtures/unit-report-reader.mjs';
import { previewGateway } from '../preview/functions/gateway.mjs';
import { validateRows, resolveBatch } from '../preview/functions/moodle/cycle-batch.mjs';

// El navegador usa el formulario, las rutas y la cookie reales. Solo se simula Firebase.
test('Edge abre la vista de Coordinación con una sesión ficticia de Sistemas', async (t) => {
  const claims = (uid) => ({
    uid,
    email: uid + '@tecplayacar.edu.mx',
    email_verified: true,
    firebase: { sign_in_provider: 'google.com' },
    auth_time: Math.floor(Date.now() / 1000),
  });
  let batchStage = 'empty';
  const offering = {id:7801,numero:'21.',materia:'Contabilidad Demo',program:'Demo',groups:['27-2 DEMO A'],teacher:'Docente Alfa',teacherId:'alfa',modality:'Virtual'};
  const other = {...offering,id:7802,numero:'22',materia:'Costos Demo',teacher:'Docente Beta',teacherId:'beta'};
  const gateway = previewGateway({
    cutStore: { find: async () => null },
    assignments: () => ({
      'coord-demo': { active: true, role: 'coordinacion', grants: [
        { cycle: 'p02', program: 'Demo', modality: 'Virtual', group: '27-2 DEMO A' }] },
      'dir-demo': { active: true, role: 'direccion', grants: [
        { cycle: 'p02', program: 'Otra', modality: '*', group: '*' }] },
    }),
    batchStore:{reportCycle:async cycle=>({cycle,status:batchStage,serial:1,at:'2027-01-04T15:00:00Z',
      courses:batchStage==='complete' ? [offering,other] : []})},
    identifyStudent:(_lote,id)=>id,
    catalogReader:()=>({
      catalog:async({courseId})=>courseId===7802 ? {courseId,course:'22 Costos Demo 27-2',activities:[{id:8005,name:'Actividad integradora de Costos',supported:true}]} : ({courseId:7801,course:'21. Contabilidad Demo 27-2',activities:[
        {id:8001,name:'Balance Demo',supported:true},{id:8002,name:'Inventario Demo',supported:true},
        {id:8003,name:'Tarea restringida Demo',supported:false},{id:8004,name:'Tarea por verificar Demo',supported:true}]}),
      snapshot:async id=>{
        if(id===8004) throw Error('Lectura ficticia incompleta');
        return {courseId:id===8005?7802:7801,expectedCount:null,activity:{id},readAt:'2027-01-04T15:00:00Z',
          students:id===8005 ? [{registration:'DEMO-01',state:'calificadas'},{registration:'DEMO-02',state:'calificadas'}] : id===8001 ? [{registration:'DEMO-01',state:'pendientes',bookGrade:0}] : []};
      }
    }),
    readReport: () => readUnitReport(reportFixture(), async () => ({program:'Demo', groups:['27-1 DEMO A'], version:1})),
    readPilot: async () => ({readAt:new Date().toISOString(), calificadas:1, pendientes:3,borradores:0,revisar:0}),
    readUnitActivity: async kind => ({
      readAt:new Date().toISOString(), instance:kind === 'foro' ? 10 : 11, grades:[], issues:[],
      counts:kind === 'foro' ? {participants:1,interventions:3} :
        {started:1,attempts:2,inprogress:1,finished:1,overdue:0,abandoned:0}
    }),
    origin: () => origin,
    systemsUid: () => 'sistemas-demo',
    directory: fileURLToPath(new URL('../preview/functions/app/browser/', import.meta.url)),
    auth: {
      async verifyIdToken(token) {
        assert.ok(['sistemas-demo', 'otra-cuenta-demo', 'coord-demo', 'dir-demo'].includes(token));
        return claims(token);
      },
      async createSessionCookie(token) {
        return token === 'sistemas-demo' ? 'sesion-de-prueba' : token;
      },
      async verifySessionCookie(value) {
        if (['coord-demo', 'dir-demo'].includes(value)) return claims(value);
        assert.equal(value, 'sesion-de-prueba');
        return claims('sistemas-demo');
      },
    },
  });
  const loginPage = await readFile(new URL('../preview/public/ingreso.html', import.meta.url));
  const loginScript = await readFile(new URL('../preview/public/ingreso.js', import.meta.url));
  const portalCss = await readFile(new URL("../preview/public/portal.css",import.meta.url));
  const font = await readFile(new URL("../preview/public/inter-latin-600.woff2", import.meta.url));
  const server = createServer((req, res) => {
    if (new URL(req.url, 'http://localhost').pathname === '/ingreso.html')
      return res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(loginPage);
    if (req.url === "/portal.css") return res.writeHead(200,{"Content-Type":"text/css"}).end(portalCss);
    if (req.url === "/inter-latin-600.woff2") return res.writeHead(200, {"Content-Type":"font/woff2"}).end(font);
    if (req.url === '/ingreso.js')
      return res
        .writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' })
        .end(loginScript);
    if (req.url === '/__/firebase/init.json')
      return res.writeHead(200, { 'Content-Type': 'application/json' }).end('{}');
    gateway(req, res);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const origin = 'http://127.0.0.1:' + server.address().port;
  const manual = process.argv.includes('--revision-coordinacion') && !process.env.CI;
  const browser = await chromium.launch({ channel: 'msedge', headless: !manual });
  try {
    await t.test('Coordinación y Dirección recorren las cuatro vistas en su ámbito', async () => {
      batchStage = 'complete';
      for (const uid of ['coord-demo', 'dir-demo']) {
        const context = await browser.newContext();
        try {
          const session = await context.request.post(origin + '/sesion', {
            headers: { Origin: origin }, data: { idToken: uid },
          });
          assert.equal(session.status(), 204);
          const page = await context.newPage();
          for (const path of ['/inicio', '/grupos', '/docentes', '/reportes']) {
            await page.goto(origin + path);
            const panel = page.getByRole('region', { name: 'Reporte de Moodle' });
            await expect(panel).toContainText('Cruce ejecutado');
            await expect(panel).toContainText(uid === 'coord-demo' ? '2 imparticiones vinculadas' : '0 imparticiones vinculadas');
            await expect(page.getByRole('link', { name: 'Cruce por ciclo' })).toHaveCount(0);
          }
          await mkdir('test-results/perfiles', { recursive: true });
          await page.screenshot({ path: 'test-results/perfiles/' + uid + '.png', fullPage: true });
          await page.goto(origin + '/asignaturas/7801?fuente=moodle&periodo=p02&carrera=Demo');
          const panel = page.getByRole('region', { name: 'Reporte de Moodle' });
          await expect(panel).toContainText(uid === 'coord-demo' ? '1 imparticiones vinculadas' : '0 imparticiones vinculadas');
          if (uid === 'dir-demo') await expect(panel).not.toContainText('Balance Demo');
        } finally { await context.close(); }
      }
    });
    for (const width of manual ? [1440] : [1440, 375, 320]) {
      await t.test(width + ' px', async (viewportTest) => {
        const context = await browser.newContext({ viewport: { width, height: 900 } });
        context.setDefaultTimeout(10000);
        try {
          const moodleRequests = [];
          let selectedUid = 'otra-cuenta-demo';
          await context.route('**/*', async (route) => {
            const url = new URL(route.request().url());
            if (url.port === '4380' || url.pathname.startsWith('/api/moodle'))
              moodleRequests.push(url.pathname);
            if (url.origin === origin) return route.continue();
            if (url.hostname !== 'www.gstatic.com') return route.abort();
            const headers = { 'Access-Control-Allow-Origin': '*' };
            if (url.pathname.endsWith('/firebase-app.js')) {
              return route.fulfill({
                headers,
                contentType: 'text/javascript',
                body: 'export function initializeApp() {}',
              });
            }
            if (url.pathname.endsWith('/firebase-auth.js')) {
              return route.fulfill({
                headers,
                contentType: 'text/javascript',
                body: `
                export function getAuth() {}
                export const inMemoryPersistence = {};
                export async function setPersistence() {}
                export class GoogleAuthProvider { setCustomParameters() {} }
                export async function signInWithPopup() { return { user: { getIdToken: () => window.testUid() } }; }
                export async function signOut() {}
              `,
              });
            }
            return route.abort();
          });
          const page = await context.newPage();
          await page.addInitScript(() => sessionStorage.setItem('academia-profile', 'sistemas'));
          await page.exposeFunction('testUid', () => selectedUid);
          batchStage = manual ? 'complete' : 'empty';
          await page.goto(origin + '/reportes');
          await expect(page).toHaveURL(origin + '/ingreso.html?continuar=%2Freportes');
          const ingresar = page.getByRole('button', { name: 'Ingresar con Google' });
          await expect(ingresar).toBeEnabled();
          assert.deepEqual((await new AxeBuilder({page}).analyze()).violations.map(v => v.id),[]);
          await page.keyboard.press('Tab');
          await expect(ingresar).toBeFocused();
          assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
          await mkdir('test-results/portal', {recursive:true});
          await page.screenshot({path:'test-results/portal/ingreso-'+width+'.png'});
          await page.keyboard.press('Enter');
          await expect(page.getByRole('status')).toContainText('Esta cuenta no tiene acceso');
          await page.screenshot({path:'test-results/portal/sin-acceso-'+width+'.png'});
          selectedUid = 'sistemas-demo';
          await ingresar.click();
          await expect(page).toHaveURL(origin + '/reportes');
          await page.reload();
          await expect(page.getByRole('heading', { name: 'Reportes', exact: true })).toBeVisible();
          if (manual) {
            await expect(page.getByRole('group', {name:'Indicadores del corte'}).locator('strong')).toHaveText(['2','2','1','67 %']);
            console.log('Revisión local lista. Cierra la pestaña de Edge al terminar.');
            await page.waitForEvent('close', {timeout:0});
            return;
          }
          const screenshot = async (name) => {
            if (!process.env.VISTA_CAPTURAS_CICLO || width === 320) return;
            await mkdir(process.env.VISTA_CAPTURAS_CICLO,{recursive:true});
            await page.evaluate(() => window.scrollTo({ top:0, behavior:'instant' }));
            await page.screenshot({fullPage:true,path:process.env.VISTA_CAPTURAS_CICLO+'/'+name+'-'+width+'.png'});
          };
          const systemsLink = async name => {
            if (width < 1024) await page.getByRole('button',{name:'Abrir menú'}).click();
            await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name,exact:true}).click();
          };
          const expandFilter = async (panel,name) => {
            const button = panel.getByRole('button',{name,exact:true});
            if(await button.getAttribute('aria-expanded') !== 'true') await button.click();
          };
          const chooseOption = async (panel,label,option) => {
            await panel.getByRole('combobox',{name:label,exact:true}).click();
            await page.getByRole('option',{name:option,exact:true}).click();
          };
          if (width === 1440) {
            await viewportTest.test('Contenido de las tarjetas en siete anchos', async () => {
              try {
                await checkCards(page, origin, stage => { batchStage = stage; });
              } finally {
                await page.setViewportSize({ width, height: 900 });
                batchStage = 'empty';
              }
            });
          }
          await viewportTest.test('Filtros aprobados en las cuatro vistas, con y sin insumos', async () => {
            try {
              await checkFilterPanels(page, origin, width, stage => { batchStage = stage; });
            } finally {
              batchStage = 'empty';
              await page.goto(origin + '/reportes');
            }
          });
          await viewportTest.test('27-2 distingue preparación, vínculo y lectura de la actividad', async () => {
            const panel=page.getByRole('region',{name:'Reporte de Moodle'});
            const cards=panel.getByRole('group',{name:'Indicadores del corte'}).locator('strong');
            await expect(panel).toContainText('Insumos pendientes de carga');
            await expect(page.locator('.demo-badge')).toHaveText('Moodle institucional');
            await expect(page.getByRole('region',{name:'Contexto del periodo, corte y grupo'})).toHaveCount(0);
            await expect(cards).toHaveText(Array(4).fill('Por confirmar'));
            await expect(panel).not.toContainText('4377');
            await screenshot('operativo-pendiente');
            batchStage='prepared';
            await page.reload();
            await expect(panel).toContainText('Insumos cargados, cruce pendiente');
            await expandFilter(panel,'Alcance del reporte');
            const preparedProgram = panel.getByRole('combobox',{name:'Carrera',exact:true});
            await expect(preparedProgram).toBeDisabled();
            await expect(preparedProgram).toContainText('Cruce pendiente');
            await expect(cards).toHaveText(Array(4).fill('Por confirmar'));
            batchStage='complete';
            await page.reload();
            await expect(panel).toContainText('Cruce ejecutado');
            await expect(cards).toHaveText(['2','2','1','67 %']);
            await expect(panel).toContainText('Cobertura parcial');
            const category = panel.getByRole('row').filter({has:page.getByRole('rowheader',{name:'Actividad integradora (Tarea)',exact:true})});
            await expect(panel).toContainText('Total de las actividades del desglose');
            const types = panel.getByRole('table',{name:'Desglose por tipo de actividad'});
            await expect(types.locator('thead th')).toHaveText(['Tipo de actividad','Calificadas','Pendientes','Sin entrega','Sin evidencia']);
            await expect(category.getByRole('cell')).toHaveText(['2','1','Por confirmar','Por confirmar']);
            for (const kind of ['Foro','Examen']) {
              const row = types.getByRole('row').filter({has:page.getByRole('rowheader',{name:kind,exact:true})});
              await expect(row.getByRole('cell')).toHaveText(Array(4).fill('Sin cobertura'));
              await expect(row.getByRole('button')).toHaveCount(0);
            }
            const graded = category.getByRole('button',{name:'2 entregas calificadas de Actividad integradora (Tarea)',exact:true});
            await graded.press('Enter');
            const gradedDetail = panel.getByRole('region',{name:'Entregas calificadas por actividad'});
            await expect(gradedDetail).toBeFocused();
            await expect(gradedDetail.getByRole('listitem')).toHaveCount(2);
            await gradedDetail.getByRole('button',{name:'Volver al resumen'}).press('Enter');
            await expect(graded).toBeFocused();
            const unifiedPending = category.getByRole('button',{name:'1 entrega pendiente de Actividad integradora (Tarea)',exact:true});
            await unifiedPending.click();
            const unifiedDetail = panel.getByRole('region',{name:'Entregas pendientes por actividad'});
            await expect(unifiedDetail.getByRole('listitem')).toHaveText(['Estudiante 1 · Estado en la actividad: Pendiente de calificar · Calificación en el libro: Nota registrada: 0']);
            await expect(unifiedDetail).toContainText('Balance Demo');
            await unifiedDetail.getByRole('button',{name:'Volver al resumen'}).click();
            await expect(unifiedPending).toBeFocused();
            await expandFilter(panel,'Alcance del reporte');
            await expandFilter(panel,'Más filtros');
            await chooseOption(panel,'Carrera','Demo');
            const navigateModule=async (name)=>{
              if(width<1024) await page.getByRole('button',{name:'Abrir menú'}).click();
              await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name,exact:true}).click();
            };
            await navigateModule('Grupos y asignaturas');
            await panel.getByRole('link',{name:'27-2 DEMO A'}).click();
            await expect(panel.getByRole('link',{name:'21. · Contabilidad Demo'})).toBeVisible();
            await expect(panel.getByRole('link',{name:'22 · Costos Demo'})).toBeVisible();
            await panel.getByRole('link',{name:'Volver a grupos'}).click();
            await navigateModule('Inicio');
            const homeMetrics = panel.locator('.metrics-grid');
            await expect(homeMetrics.locator('.metric').filter({has:page.getByText('Entregas recibidas',{exact:true})}).locator('strong')).toHaveText('3');
            await page.getByRole('link',{name:/Pendientes de calificar.*1/}).click();
            await expect(page).toHaveURL(/carrera=Demo/);
            const firstPending=panel.getByRole('button',{name:'Pendientes de Balance Demo: 1'});
            await firstPending.click();
            const detail = panel.getByRole('region',{name:'Detalle de la actividad · Balance Demo'});
            const delivery = 'Estudiante 1 · Estado en la actividad: Pendiente de calificar';
            const cut = '2027-01-04T15:00:00Z';
            await expect(detail.getByText(delivery, {exact:true})).toBeVisible();
            await expect(detail.locator('time')).toHaveAttribute('datetime',cut);
            await panel.getByRole('button',{name:'Volver al resumen'}).click();
            await expect(firstPending).toBeFocused();
            await navigateModule('Seguimiento docente');
            const teacher=panel.getByRole('table',{name:'Seguimiento docente'}).getByRole('row').filter({hasText:'Docente Alfa'});
            await expect(teacher).toContainText('Sin criterio de plazo');
            await teacher.getByRole('link',{name:'Ver detalle'}).click();
            await panel.getByRole('button',{name:'Pendientes de Balance Demo: 1'}).click();
            await expect(detail).toContainText('Estudiantes y entregas · 1');
            await expect(detail.getByText('Estudiante 1 · Pendiente de calificar',{exact:true})).toBeVisible();
            await expect(detail.locator('time')).toHaveAttribute('datetime',cut);
            await expect(page).toHaveURL(/carrera=Demo/);
            await navigateModule('Grupos y asignaturas');
            await panel.getByRole('link',{name:'27-2 DEMO A'}).click();
            await expect(panel).toContainText('Población del grupo por confirmar');
            await panel.getByRole('link',{name:'21. · Contabilidad Demo'}).click();
            await expect(panel.getByRole('button',{name:'Pendientes de Balance Demo: 1'})).toHaveCount(0);
            await navigateModule('Reportes');
            await expandFilter(panel,'Alcance del reporte');
            await panel.getByRole('button',{name:'Restablecer filtros'}).click();
            await expect(cards).toHaveText(['2','2','1','67 %']);
            const switchQuery=async name=>{
              if(width>700) await page.getByRole('button',{name,exact:true}).click();
              else {
                const combo=page.getByRole('combobox',{name:'Consulta',exact:true});
                await expect(page.getByRole('listbox',{includeHidden:true})).toHaveCount(0);
                await combo.click();
                await page.getByRole('option',{name,exact:true}).click();
                await expect(combo).toContainText(name);
                await expect(page.getByRole('listbox',{includeHidden:true})).toHaveCount(0);
              }
            };
            await switchQuery('Estudiantes con tarea calificada');
            await expect(cards).toHaveText(['2','2']);
            await expect(panel.getByRole('button',{name:'Actividad integradora de Costos',exact:true})).toHaveCount(2);
            await switchQuery('Docentes con pendientes');
            await expect(cards).toHaveText(['1','1','0','1']);
            await expect(panel.getByRole('table',{name:'Seguimiento docente'})).toContainText('Docente Alfa');
            await switchQuery('Entregas calificadas y pendientes');
            await expandFilter(panel,'Más filtros');
            await chooseOption(panel,'Asignatura e impartición','21. Contabilidad Demo');
            const task=panel.getByLabel('Actividad Moodle');
            await task.selectOption('8001');
            await expect(cards).toHaveText(['1','0','1','0 %']);
            for(const name of ['Ver detalle de Balance Demo','Pendientes de Balance Demo: 1']){
              const originBtn=panel.getByRole('button',{name,exact:true});
              await originBtn.click();
              const detail=panel.getByRole('region',{name:'Detalle de la actividad · Balance Demo'});
              await expect(detail).toContainText('ID de actividad en Moodle: 8001');
              await expect(detail.locator('time')).toHaveAttribute('datetime','2027-01-04T15:00:00Z');
              await detail.getByRole('button',{name:'Volver al resumen'}).click();
              await expect(originBtn).toBeFocused();
              await expect(task).toHaveValue('8001');
            }
            await screenshot('operativo-con-lectura-demo');
            await task.selectOption('8002');
            await expect(cards).toHaveText(['0','0','0','Sin entregas']);
            await task.selectOption('8003');
            await expect(panel).toContainText('Sin cobertura para esta selección');
            await expect(cards).toHaveText(Array(4).fill('Por confirmar'));
            await task.selectOption('8004');
            await expect(panel).toContainText('Lectura pendiente de verificar');
            await expect(cards).toHaveText(Array(4).fill('Por confirmar'));
            await chooseOption(panel,'Ciclo','27-1 · Ensayo');
          });
          await viewportTest.test('Reportes reales conserva corte, filtro y foco por actividad', async () => {
            await expect(page.getByRole('link',{name:'Moodle real',exact:true})).toHaveAttribute('aria-current','page');
            const queryName = 'Entregas calificadas y pendientes';
            if (width > 700) {
              const query = page.getByRole('button', {name:queryName, exact:true});
              await query.click();
              await expect(query).toHaveAttribute('aria-pressed', 'true');
            } else {
              await page.getByRole('combobox',{name:'Consulta',exact:true}).click();
              await page.getByRole('option',{name:queryName,exact:true}).click();
            }
            const panel = page.getByRole('region', {name:'Reporte de Moodle'});
            const breakdown = panel.getByRole('table',{name:'Desglose por tipo de actividad'});
            await expect(breakdown).toBeVisible();
            await expect(breakdown.locator('thead th')).toHaveText(['Tipo de actividad','Calificadas','Pendientes','Sin entrega','Sin evidencia']);
            await expect(breakdown.locator('td[data-label="Sin entrega"],td[data-label="Sin evidencia"]')).toHaveText(Array(6).fill('Por confirmar'));
            if (width < 640) {
              const cell = breakdown.getByRole('cell').first();
              await expect(cell).toHaveCSS('display','block');
              assert.ok(await cell.evaluate(el => getComputedStyle(el,'::before').content.includes('Calificadas')));
            }
            await expect(panel).toContainText('1 curso y 3 actividades');
            const cards = panel.getByRole('group',{name:'Indicadores del corte'});
            await expect(cards.locator('button > span')).toHaveText(['Estudiantes únicos', 'Entregas calificadas', 'Entregas pendientes', 'Avance de calificación']);
            await expect(cards.locator('strong')).toHaveText(['20','40','20','67 %']);
            await expect(panel).toContainText('40 de 60 pares');
            await expect(page.getByText('Docente Demo E', {exact:true})).toHaveCount(0);
            const cut = await panel.locator('time').getAttribute('datetime');
            const expand = async (name) => {
              const button = panel.getByRole('button',{name,exact:true});
              if (await button.getAttribute('aria-expanded') !== 'true') await button.click();
            };
            const filters = async () => { await expand('Alcance del reporte'); await expand('Más filtros'); };
            await filters();
            const group = panel.getByRole('combobox', {name:'Grupo',exact:true});
            const filter = panel.getByRole('combobox', {name:'Tipo de actividad',exact:true});
            const choose = async (control, name) => {
              await control.click();
              await page.getByRole('option',{name,exact:true}).click();
              await expect(page.getByRole('listbox')).toHaveCount(0);
            };
            await expect(group).toContainText('Todos en mi ámbito');
            await expect(panel).toContainText('Impartición según SPAI · versión 1 · Carrera Demo.');
            await expect(panel).toContainText('Actividades con evidencia: 3 de 3');
            await expect(panel.getByRole('combobox',{name:'Unidad',exact:true})).toBeDisabled();
            const first = panel.getByRole('button',{name:'Ver detalle de Actividad Integradora'});
            await first.click();
            await expect(panel.getByRole('region',{name:'Detalle de la actividad · Actividad Integradora'})).toContainText('Entregas pendientes');
            await panel.getByRole('button',{name:'Volver al resumen'}).click();
            await expect(first).toBeFocused();
            await expect(filter).toContainText('Todas las actividades');
            await expect(panel.locator('time')).toHaveAttribute('datetime',cut);
            for (const [type, title, metrics] of [
              ['tarea','Actividad Integradora',['Entregas calificadas','Entregas pendientes']],
              ['foro','Foro de Participación',['Participantes distintos','Intervenciones','Notas globales']],
              ['examen','Examen',['Estudiantes con intentos','Intentos finalizados','Notas finales']],
            ]) {
              const typeLabel = {tarea:'Actividad integradora (Tarea)',foro:'Foro',examen:'Examen'}[type];
              await choose(filter, typeLabel);
              await expect(panel).toContainText('Actividades con evidencia: 1 de 1');
              if (type === 'tarea') await expect(cards.locator('strong')).toHaveText(['20','0','20','0 %']);
              else await expect(cards.locator('strong').nth(2)).toHaveText('Por confirmar');
              const opener = panel.getByRole('button',{name:'Ver detalle de ' + title});
              await opener.click();
              const detail = panel.getByRole('region',{name:'Detalle de la actividad · ' + title});
              await expect(detail.getByRole('heading')).toBeFocused();
              await expect(detail.locator('time')).toHaveAttribute('datetime',cut);
              if (type === 'tarea') {
                const deliveries = detail.getByRole('table',{name:'Cruce de entregas con el libro'});
                await expect(deliveries.locator('tbody tr')).toHaveCount(20);
                await expect(deliveries.getByText('Nota registrada: 0',{exact:true})).toBeVisible();
                await expect(deliveries.getByText('Sin nota registrada',{exact:true})).toBeVisible();
                await expect(deliveries.getByText('Por confirmar',{exact:true})).toBeVisible();
                await expect(cards).toContainText('Recibidas y pendientes de calificar en la actividad');
                await expect(cards).toContainText('Con nota en el libro: 18 · 1 por confirmar');
              }
              const values = type === 'tarea' ? [0,20] : type === 'foro' ? [19,40,20] : [20,20,20];
              for (const [i,label] of metrics.entries())
                await expect(detail.locator('dl div').filter({has:page.getByText(label,{exact:true})}).locator('dd')).toHaveText(String(values[i]));
              if (type === 'tarea') {
                await expect(detail).toContainText('ID de actividad en Moodle: 9001');
                const audit = await new AxeBuilder({page}).include('app-moodle-unit-report').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
                assert.deepEqual(audit.violations.map(v=>v.id),[]);
                await expect(panel).toContainText('pendiente de conciliación con Escolares');
              }
              await detail.getByRole('button',{name:'Volver al resumen'}).click();
              const params = new URL(page.url()).searchParams;
              assert.equal(params.get('fuente'), 'moodle');
              assert.equal(params.get('reporte'), 'entregas');
              assert.equal(params.get('lectura'), cut);
              await expect(opener).toBeFocused();
              if (type === 'tarea') {
                const pending = breakdown.getByRole('button',{name:'Pendientes de Actividad Integradora: 20',exact:true});
                await pending.click();
                await expect(detail).toContainText('ID de actividad en Moodle: 9001');
                await detail.getByRole('button',{name:'Volver al resumen'}).click();
                await expect(pending).toBeFocused();
              }
              await expect(filter).toContainText(typeLabel);
              await expect(panel.locator('time')).toHaveAttribute('datetime',cut);
            }
            await choose(group,'27-1 DEMO A · población por conciliar');
            await expect(panel).toContainText('Sin cobertura para esta selección');
            await expect(cards).toHaveCount(0);
            await expect(breakdown).toHaveCount(0);
            await expect(panel.getByRole('button',{name:'Volver al resumen'})).toHaveCount(0);
            await expect(panel.locator('time')).toHaveAttribute('datetime',cut);
            await choose(group,'Todos en mi ámbito');
            await expect(filter).toContainText('Examen');
            await expect(cards.locator('strong')).toHaveText(['20','20','Por confirmar','100 %']);
            await panel.getByRole('button',{name:'Restablecer filtros'}).click();
            await expect(filter).toContainText('Todas las actividades');
            await expect(group).toContainText('Todos en mi ámbito');
            await expect(cards.locator('strong')).toHaveText(['20','40','20','67 %']);
            await expect(panel.locator('time')).toHaveAttribute('datetime',cut);
            await expect(breakdown.getByRole('row')).toHaveCount(4);
            await choose(filter,'Examen');
            await panel.getByRole('button',{name:'Cambiar corte'}).click();
            const date = panel.getByLabel('Consultar corte por fecha');
            let liveReads = 0;
            page.on('request', request => {
              if (new URL(request.url()).pathname === '/api/sistemas/reporte-unidad-1') liveReads++;
            });
            await date.fill('2020-01-01');
            await panel.getByRole('button',{name:'Consultar el corte seleccionado'}).click();
            await expect(panel).toContainText('Sin datos para este corte');
            await expect(breakdown).toHaveCount(0);
            await expect(date).toHaveValue('2020-01-01');
            await expect(page).toHaveURL(/fechaReal=2020-01-01/);
            await page.reload();
            await filters();
            await panel.getByRole('button',{name:'Cambiar corte'}).click();
            await expect(date).toHaveValue('2020-01-01');
            await expect(panel).toContainText('Sin datos para este corte');
            assert.equal(liveReads, 0);
            await panel.getByRole('button',{name:'Ver la lectura actual'}).click();
            await expect(cards.locator('strong')).toHaveCount(4);
            await expect(date).toHaveValue('');
            await expect(filter).toContainText('Examen');
            await expect(page).not.toHaveURL(/fechaReal=/);
            assert.equal(liveReads, 1);
            await page.getByRole('link',{name:'Datos simulados',exact:true}).click();
            await expect(panel).toHaveCount(0);
          });
          await viewportTest.test('La nota del libro no modifica el avance de la tarea ni pasa al 27-2', async () => {
            const endpoint = '**/api/sistemas/reporte-unidad-1';
            const report = await readUnitReport(gradebookFixture(), async () => ({
              program: 'Demo', groups: ['27-1 DEMO A'], version: 1,
            }));
            const respond = route => route.fulfill({ json: report });
            await page.route(endpoint, respond);
            try {
              await page.goto(origin + '/reportes?fuente=moodle&periodo=p01&reporte=entregas&tipoReal=tarea');
              const panel = page.getByRole('region', { name: 'Reporte de Moodle' });
              const cards = panel.getByRole('group', { name: 'Indicadores del corte' });
              await expect(cards.locator('strong')).toHaveText(['20', '1', '19', '5 %']);
              await expect(cards).toContainText('Con nota en el libro: 19');
              await expect(panel).toContainText('1 de 20 pares');
              const cut = await panel.locator('time').getAttribute('datetime');
              const opener = panel.getByRole('button', { name: 'Pendientes de Actividad Integradora: 19' });
              await screenshot('ensayo-libro-resumen');
              await opener.click();
              const detail = panel.getByRole('region', { name: 'Detalle de la actividad · Actividad Integradora' });
              await expect(detail.getByRole('heading')).toBeFocused();
              await expect(detail.locator('time')).toHaveAttribute('datetime', cut);
              const rows = detail.getByRole('table', { name: 'Cruce de entregas con el libro' }).locator('tbody tr');
              await expect(rows).toHaveCount(20);
              await expect(rows.filter({ hasText: 'Calificada' })).toHaveCount(1);
              const pending = rows.filter({ hasText: 'Pendiente de calificar' });
              await expect(pending.filter({ hasText: 'Nota registrada:' })).toHaveCount(19);
              await expect(pending.getByText('Nota registrada: 0', { exact: true })).toBeVisible();
              await screenshot('ensayo-libro-detalle');
              await detail.getByRole('button', { name: 'Volver al resumen' }).click();
              await expect(opener).toBeFocused();
              await expect(panel.locator('time')).toHaveAttribute('datetime', cut);
              await expandFilter(panel, 'Alcance del reporte');
              await expandFilter(panel, 'Más filtros');
              await expect(panel.getByRole('combobox', { name: 'Tipo de actividad', exact: true }))
                .toContainText('Actividad integradora (Tarea)');
              await chooseOption(panel, 'Ciclo', '27-2 · Operativo');
              await expect(cards.locator('strong')).toHaveText(['2', '2', '1', '67 %']);
              await expect(panel).not.toContainText('Con nota en el libro: 19');
              await expect(panel).not.toContainText('4377');
              const params = new URL(page.url()).searchParams;
              assert.equal(params.get('periodo'), 'p02');
              assert.notEqual(params.get('lectura'), cut);
              assert.equal(params.has('detalleReal'), false);
            } finally {
              await page.unroute(endpoint, respond);
            }
          });
          await viewportTest.test('Sistemas consulta foro y examen de Unidad 1', async () => {
            await systemsLink('Piloto de lectura Moodle');
            await page.getByRole('link',{name:'Foro de Participación',exact:true}).click();
            await expect(page.getByRole('row',{name:'Intervenciones (temas y respuestas) 3'})).toBeVisible();
            await page.getByRole('link',{name:'Examen',exact:true}).click();
            await expect(page.getByRole('row',{name:'Intentos registrados 2'})).toBeVisible();
            await page.getByRole('link',{name:'Volver a Reportes'}).click();
          });
          await viewportTest.test('Sistemas carga SPAI, revisa excepciones y retoma el ciclo', async () => {
            let saved = null, projected;
            await page.route('**/api/sistemas/cruces/*', async route => {
              const cycle = new URL(route.request().url()).pathname.split('/').at(-1);
              const empty = { cycle, revision:0, version:null, status:'empty', at:null, versions:[], result:null };
              if (route.request().method() === 'GET')
                return route.fulfill({json:cycle === 'p01' && saved ? saved : empty});
              const input = route.request().postDataJSON();
              if (input.action === 'save') {
                assert.match(input.sourceHash, /^[a-f0-9]{64}$/);
                projected = validateRows(cycle, input.rows);
                saved = {...empty, revision:1, version:'demo', status:'prepared',
                  at:'2026-12-01T17:00:00Z', versions:[{id:'demo',serial:1}]};
                return route.fulfill({status:204});
              }
              assert.equal(input.version, saved.version);
              assert.equal(input.revision, saved.revision);
              const result = resolveBatch('p01', projected, [{id:10, fullname:'101. Seminario ficticio 27-1'}]);
              const at='2026-12-01T18:00:00Z';
              saved={cycle, revision:1, version:'demo', status:'complete', at, versions:[{id:'demo',serial:1}],
                result:{...result,at,serial:1}};
              return route.fulfill({status:204});
            });
            await systemsLink('Cruce por ciclo');
            await page.locator('select').and(page.getByLabel('Ciclo',{exact:true})).selectOption('p01');
            await page.getByLabel('Cargar insumo SPAI').setInputFiles(fileURLToPath(new URL('../docs/ejemplos-insumos/asignaciones-27-1-ficticio.xlsx',import.meta.url)));
            await page.getByRole('button',{name:'Guardar insumo validado'}).click();
            await expect(page.getByText('Insumos cargados, cruce pendiente', {exact:false})).toBeVisible();
            await expect(page.getByRole('heading',{name:'Último cruce válido'})).toHaveCount(0);
            await page.getByRole('button',{name:'Ejecutar cruce'}).click();
            await expect(page.getByRole('heading',{name:'Último cruce válido'})).toBeVisible();
            await expect(page.getByText('Sin coincidencia en el catálogo visible',{exact:false})).toBeVisible();
            const audit = await new AxeBuilder({page}).include('main').withTags(['wcag2a','wcag2aa','wcag21aa','wcag22aa']).analyze();
            assert.deepEqual(audit.violations.map(v=>v.id),[]);
            assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
            await page.reload();
            await page.locator('select').and(page.getByLabel('Ciclo',{exact:true})).selectOption('p01');
            await expect(page.getByLabel('Versión guardada de SPAI')).toHaveValue('demo');
            await page.locator('select').and(page.getByLabel('Ciclo',{exact:true})).selectOption('p02');
            await expect(page.getByText('Todavía no hay un cruce válido',{exact:false})).toBeVisible();
            await page.getByRole('link',{name:'Reportes',exact:true}).last().click();
            await page.getByRole('link',{name:'Datos simulados',exact:true}).click();
            await expect(page.getByTestId('report-pending')).toBeVisible();
            await screenshot('aprobada-simulada');
          });
          await viewportTest.test(
            'actividad, listas, corte y cambio de contexto a ' + width + ' px',
            async () => {
              const tracking = page.getByRole('region', { name: 'Seguimiento de tareas' });
              const query = async (label) => {
                if (width > 700)
                  await page.getByRole('button', { name: label, exact: true }).click();
                else {
                  await page.getByRole('combobox', { name: 'Consulta', exact: true }).click();
                  await page.getByRole('option', { name: label, exact: true }).click();
                  await expect(page.getByRole('listbox', { includeHidden: true })).toHaveCount(0);
                }
              };
              const capture = async (name, locator) => {
                if (!process.env.VISTA_CAPTURAS) return;
                await mkdir(process.env.VISTA_CAPTURAS, { recursive: true });
                if (locator) {
                  const bounds = await locator.boundingBox();
                  await page.setViewportSize({ width, height: Math.ceil(bounds.height) + 320 });
                  await locator.evaluate((el) =>
                    el.scrollIntoView({ block: 'center', behavior: 'instant' }),
                  );
                  await locator.screenshot({
                    path: process.env.VISTA_CAPTURAS + '/' + name + '-' + width + '.png',
                  });
                  await page.setViewportSize({ width, height: 900 });
                } else {
                  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
                  await page.screenshot({
                    path: process.env.VISTA_CAPTURAS + '/' + name + '-' + width + '.png',
                  });
                }
              };
              await query('Docentes con pendientes');
              const originButton = page.getByRole('button', {
                name: 'Ver las 2 entregas pendientes de Docente Demo E',
                exact: true,
              });
              await expect(originButton).toBeVisible();
              await capture('docentes');
              await capture('desglose', page.locator('section.breakdown'));
              await originButton.focus();
              await page.keyboard.press('Enter');
              const rows = tracking.getByRole('listitem');
              await expect(
                tracking.getByRole('heading', { name: 'Pendientes de calificar' }),
              ).toBeFocused();
              await expect(rows).toHaveCount(2);
              for (const [i, id] of ['DEMO-C19', 'DEMO-C20'].entries())
                await expect(rows.nth(i)).toContainText(id);
              await expect(tracking).toContainText('Balance inicial');
              await expect(tracking).toContainText('ADM-102');
              await expect(tracking).toContainText('18 de 20 entregas calificadas');
              await expect(tracking).toContainText('90%');
              await expect(tracking.getByRole('combobox')).toHaveCount(0);
              await capture('pendientes', tracking);
              await expect(tracking.getByRole('button', { name: '0 Por revisar' })).toBeVisible();
              await expect(tracking.getByRole('button', { name: '0 Borradores' })).toBeVisible();
              await tracking.getByRole('button', { name: '4 Sin entrega' }).click();
              await page.reload();
              await expect(rows).toHaveCount(4);
              for (const [i, id] of ['DEMO-C21', 'DEMO-C22', 'DEMO-C23', 'DEMO-C24'].entries()) {
                await expect(rows.nth(i)).toContainText(id);
                await expect(rows.nth(i)).toContainText('05/11/2026 18:00');
                await expect(rows.nth(i)).toContainText('1 día 5 horas 59 minutos de atraso');
              }
              await expect(tracking).toContainText('06/11/2026 23:59 · Cancún');
              assert.ok(
                await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
              );
              assert.deepEqual(
                (await new AxeBuilder({ page }).analyze()).violations.map((v) => [
                  v.id,
                  v.nodes.map((n) => n.target),
                ]),
                [],
              );
              await capture('tareas', tracking);
              await tracking.getByRole('button', { name: 'Volver al desglose' }).click();
              await expect(originButton).toBeFocused();
              await expect(tracking).toHaveCount(0);
              await page.goBack();
              await expect(rows).toHaveCount(4);
              await page.goBack();
              await expect(rows).toHaveCount(2);
              await tracking.getByRole('button', { name: 'Volver al desglose' }).click();
              await page
                .getByRole('button', { name: 'Ver las 6 entregas pendientes de Docente Demo D' })
                .click();
              const activities = tracking.getByRole('button', { name: / · 1 entrega/ });
              await expect(activities).toHaveCount(6);
              await activities.first().click();
              await expect(rows).toHaveCount(1);
              await tracking.getByRole('button', { name: 'No calculable Sin entrega' }).click();
              await expect(tracking).toContainText('Población de la actividad por confirmar');
              await expect(rows).toHaveCount(0);
              await query('Estudiantes con tarea calificada');
              await page
                .getByRole('button', {
                  name: 'Ver las 3 entregas calificadas de Estudiante Reporte Demo 1',
                  exact: true,
                })
                .click();
              await expect(activities).toHaveCount(3);
              await activities.last().click();
              await expect(rows).toHaveCount(1);
              await expect(rows.first()).toContainText('REP-DEMO-01');
              await page.goto(
                origin +
                  '/reportes?periodo=p01&grupo=g01&asignatura=i01&actividadDetalle=a01&listaDetalle=pendiente',
              );
              await expect(tracking).toContainText('Plan de cuidados');
              await expect(tracking).toContainText('75%');
              await expect(rows).toHaveCount(6);
              await expect(tracking).not.toContainText('DEMO-C');
              await page.goto(origin + '/reportes?periodo=p01&grupo=sin-coincidencias');
              await expect(
                page.getByRole('heading', { name: 'Sin resultados para estos filtros' }),
              ).toBeVisible();
              await expect(tracking).toHaveCount(0);
              assert.deepEqual(moodleRequests, []);
            },
          );
          for (const path of ['/admin/insumos', '/reportes/moodle']) {
            assert.equal((await context.request.get(origin + path)).status(), 403);
          }
          if (width < 640) await page.getByRole('button', { name: 'Abrir menú' }).click();
          await expect(
            page.getByText('Vista previa de Coordinación', { exact: false }).first(),
          ).toBeVisible();
          await expect(page.locator('app-profile-selector')).toHaveCount(0);
          await expect(page.getByRole('link', { name: 'Insumos por ciclo' })).toHaveCount(0);
          // Salir del caso sin coincidencias y comprobar el mismo grupo en ambos módulos.
          await page.goto(origin + '/reportes?periodo=p01&corte=c01&grupo=g01');
          await expect(page.getByRole('heading', { name: 'Reportes', exact: true })).toBeVisible();
          for (const [label, path, detailLink, detailHeading] of [
            ['Grupos y asignaturas', '/grupos', 'Ver grupo', 'Grupo ENF-301'],
            ['Seguimiento docente', '/docentes', 'Ver detalle de Docente Demo A', 'Docente Demo A'],
          ]) {
            if (width < 640) await page.getByRole('button', { name: 'Abrir menú' }).click();
            const menuLink = page.getByRole('navigation', { name: 'Navegación principal' })
              .getByRole('link', { name: label, exact: true });
            const destination = new URL(await menuLink.getAttribute('href'), origin);
            assert.equal(destination.pathname, path);
            assert.equal(destination.searchParams.get('grupo'), 'g01');
            // La página sigue abierta, pero la siguiente importación requiere una sesión nueva.
            await context.clearCookies();
            await menuLink.click();
            await expect(ingresar).toBeVisible();
            assert.equal(new URL(page.url()).searchParams.get('continuar'), destination.pathname + destination.search);
            await ingresar.click();
            await expect(page).toHaveURL(destination.href);
            await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
            await page.getByRole('link', { name: detailLink, exact: true }).click();
            await expect(page.getByRole('heading', { name: detailHeading, exact: true })).toBeVisible();
            await page.getByRole('navigation', { name: 'Ruta de navegación' })
              .getByRole('link', { name: label, exact: true }).click();
            await expect(page.getByRole('heading', { name: label, exact: true })).toBeVisible();
          }
          assert.ok(
            await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
          );
          await page.getByRole('button', { name: 'Salir' }).click();
          await expect(page).toHaveURL(origin + '/ingreso.html');
          assert.ok(!(await context.cookies()).some((cookie) => cookie.name === '__session'));
          await page.goto(origin + '/reportes');
          await expect(page).toHaveURL(origin + '/ingreso.html?continuar=%2Freportes');
        } finally {
          await context.close();
        }
      });
    }
  } finally {
    await browser.close();
  }
});
