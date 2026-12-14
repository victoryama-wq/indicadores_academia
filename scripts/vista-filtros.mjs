import assert from 'node:assert/strict';
import { appendFile, mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { expect } from '@playwright/test';

const general = ['Periodo', 'Corte', 'Carrera', 'Modalidad', 'Grupo', 'Docente', 'Asignatura e impartición', 'Tipo de actividad', 'Unidad'];
const report = ['Ciclo', 'Información al…', 'Carrera', 'Modalidad', 'Grupo'];

async function dimensions(fields, trace, stage, phase) {
  const sample = await fields.evaluateAll(elements => {
    const panel = document.querySelector('app-context-filters .filter-panel');
    return {
      path: location.pathname,
      source: new URLSearchParams(location.search).get('fuente'),
      viewport: [innerWidth, innerHeight],
      scroll: [scrollX, scrollY],
      readyState: document.readyState,
      fonts: document.fonts.status,
      expanded: panel?.querySelector('[aria-controls="advanced-fields"]')?.ariaExpanded,
      advancedHidden: panel?.querySelector('#advanced-fields')?.hidden,
      animations: panel?.getAnimations({subtree: true}).map(a => ({
        name: a.transitionProperty || a.animationName,
        target: a.effect?.target?.className,
        state: a.playState,
      })),
      fields: elements.map(el => ({
        label: el.querySelector('mat-label')?.textContent.trim(),
        rect: el.getBoundingClientRect().toJSON(),
      })),
    };
  });
  // Conservar el instante de la aserción aunque esta interrumpa el recorrido.
  await appendFile(trace, JSON.stringify({stage, phase, ...sample}) + '\n');
  return sample.fields.map(({rect: {left, top, width, height}}) =>
    [left, top, width, height].map(Math.round));
}

async function capturePanel(page, panel, dir, name) {
  if (!dir) return;
  await page.evaluate(() => document.fonts.ready);
  await panel.evaluate(async el => {
    await Promise.all(el.getAnimations({subtree:true}).filter(a => a.effect?.getTiming().iterations !== Infinity).map(a => a.finished.catch(() => {})));
  });
  await panel.getByRole('button', {name:'Restablecer filtros'}).waitFor();
  const box = await panel.evaluate(el => {
    const r = el.getBoundingClientRect();
    return {x:0, y:Math.max(0, Math.floor(r.top + scrollY) - 8), width: innerWidth, height:Math.ceil(r.height) + 16};
  });
  await page.screenshot({path:join(dir, name + '.png'), fullPage:true, clip:box, animations:'disabled'});
}

export async function checkFilterPanels(page, origin, width, setStage) {
  const trace = join('test-results', 'filtros', width + '.jsonl');
  await mkdir('test-results/filtros', {recursive: true});
  await writeFile(trace, JSON.stringify({
    sha: process.env.GITHUB_SHA, run: process.env.GITHUB_RUN_ID, attempt: process.env.GITHUB_RUN_ATTEMPT,
    browser: page.context().browser()?.version(), width,
  }) + '\n');
  const dir = process.env.VISTA_CAPTURAS_FILTROS;
  if (dir) await mkdir(dir, {recursive:true});
  for (const route of ['inicio', 'grupos', 'docentes', 'reportes']) {
    const isReport = route === 'reportes';
    const names = isReport ? report : general;
    const columns = width >= 1280 ? (isReport ? 5 : 4) : 1;
    let reference;
    for (const stage of ['referencia', 'empty', 'complete']) {
      setStage(stage);
      const query = stage === 'referencia' ? 'fuente=simulada&periodo=p01' : 'fuente=moodle&periodo=p02';
      await page.goto(origin + '/' + route + '?' + query);
      const panel = page.locator('app-context-filters .filter-panel');
      const toggle = panel.getByRole('button', {name:isReport ? /Alcance del reporte/ : /Filtros de consulta/});
      await toggle.waitFor();
      if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
      const fields = panel.locator('mat-form-field:visible');
      await expect(fields.locator('mat-label')).toHaveText(names);
      if (stage !== 'referencia') {
        const region = page.getByRole('region',{name:'Reporte de Moodle'});
        await expect(region).toContainText(stage === 'empty' ? 'Insumos pendientes de carga' : 'Cruce ejecutado');
        const program = panel.getByRole('combobox',{name:'Carrera',exact:true});
        await expect(program).toContainText(stage === 'empty' ? 'Pendiente de carga' : 'Todas las carreras');
        await expect(panel.getByRole('combobox',{name:names[1],exact:true})).toContainText(stage === 'empty' ? 'Pendiente de lectura' : /10:00:00.*Cancún/);
        if (stage === 'empty') {
          const more = panel.getByRole('button',{name:'Más filtros'});
          if (isReport) {
            await more.click();
            await expect(more).toHaveAttribute('aria-expanded', 'true');
          }
          for (const name of general.slice(2)) {
            const selector = panel.getByRole('combobox',{name,exact:true});
            await expect(selector).toBeDisabled();
            await expect(selector).toContainText('Pendiente de carga');
          }
          if (isReport) {
            await more.click();
            // Restablecer ya era visible con los cuatro campos avanzados abiertos.
            try {
              await expect(more).toHaveAttribute('aria-expanded', 'false');
              await expect(panel.locator('#advanced-fields')).toBeHidden();
              await expect(fields.locator('mat-label')).toHaveText(names);
            } catch (error) {
              await dimensions(fields, trace, stage, 'fallo-cierre');
              throw error;
            }
          }
        } else {
          await expect(program).toBeEnabled();
        }
      }
      await expect(panel.getByRole('button',{name:'Restablecer filtros'})).toBeVisible();
      const boxes = await dimensions(fields, trace, stage, 'panel');
      assert.equal(new Set(boxes.map(b => b[0])).size, columns, route);
      if (width >= 1280) assert.equal(new Set(boxes.slice(0, columns).map(b => b[1])).size, 1);
      assert.equal(new Set(boxes.map(b => b[3])).size, 1, [stage, route, width, JSON.stringify(boxes)].join(" "));
      const shape = boxes.map(([left,top,w,h]) => [left-boxes[0][0],top-boxes[0][1],w,h]);
      if (stage === 'referencia') reference = shape;
      else assert.deepEqual(shape, reference, route + ' · ' + width);
      if (stage !== 'referencia') {
        const date = panel.getByLabel('Consultar corte por fecha');
        await expect(date).toBeHidden();
        await panel.getByRole('button',{name:'Cambiar corte'}).click();
        await expect(date).toBeVisible();
        const opened = await dimensions(fields, trace, stage, 'corte-abierto');
        // El editor queda después de la cuadrícula. El scroll puede cambiar al enfocar el botón.
        assert.deepEqual(opened.map(([x,y,w,h]) => [x,y-opened[0][1],w,h]),boxes.map(([x,y,w,h]) => [x,y-boxes[0][1],w,h]));
        if (isReport && stage === 'complete') await capturePanel(page,panel,dir,route+'-fecha-'+width);
        await panel.getByRole('button',{name:'Cambiar corte'}).click();
      }
      await capturePanel(page,panel,dir,route+'-'+stage+'-'+width);
    }
  }
  const panel = page.locator('app-context-filters .filter-panel');
  const select = async (label, value) => {
    const combo = panel.getByRole('combobox',{name:label,exact:true});
    await combo.click();
    await page.getByRole('option',{name:value,exact:true}).click();
    await expect(combo).toContainText(value);
    await expect(page.getByRole('listbox',{includeHidden:true})).toHaveCount(0);
  };
  await select('Carrera','Demo');
  const cards = page.getByRole('group',{name:'Indicadores del corte'}).locator('strong');
  await expect(cards).toHaveText(['2','2','1','67 %']);
  const cut = new URL(page.url()).searchParams.get('lectura');
  assert.equal(cut, '2027-01-04T15:00:00Z');
  await select('Grupo','27-2 DEMO A');
  await expect(cards).toHaveText(Array(4).fill('Por confirmar'));
  if (width < 1024) await page.getByRole('button',{name:'Abrir menú'}).click();
  await page.getByRole('navigation',{name:'Navegación principal'}).getByRole('link',{name:'Seguimiento docente',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Seguimiento docente',exact:true})).toBeVisible();
  await expect(page.getByText(/Población del grupo por confirmar con Escolares/)).toBeVisible();
  for (const [key, expected] of Object.entries({carrera:'Demo',grupo:'27-2 DEMO A',lectura:cut})) {
    assert.equal(new URL(page.url()).searchParams.get(key), expected);
  }
  await page.goBack();
  await expect(cards).toHaveText(Array(4).fill('Por confirmar'));
  await expect(panel.getByRole('combobox',{name:'Grupo',exact:true})).toContainText('27-2 DEMO A');
  await expect(panel.getByRole('combobox',{name:'Carrera',exact:true})).toContainText('Demo');
  await select('Grupo','Todos en mi ámbito');
  await select('Carrera','Todas las carreras');
  await expect(cards).toHaveText(['2','2','1','67 %']);
  assert.equal(new URL(page.url()).searchParams.get('lectura'),cut);
}
