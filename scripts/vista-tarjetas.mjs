import assert from 'node:assert/strict';
import { expect } from '@playwright/test';
import { join } from 'node:path';

export async function checkCards(page, origin, setStage) {
  const widths = [320, 360, 375, 390, 768, 1024, 1440];
  const dir = process.env.VISTA_CAPTURAS_TARJETAS;
  const grid = page.locator('app-metrics .metrics-grid');
  const values = grid.locator('strong');
  const demo = 'fuente=simulada&periodo=p01&corte=c01&carrera=enf&modalidad=escolarizada&grupo=g01';
  for (const [path, stage] of [
    ['inicio', 'empty'],
    ['inicio', 'complete'],
    ['inicio', 'demo'],
    ['grupos/g01', 'demo'],
    ['asignaturas/i01', 'demo'],
    ['actividades/a01', 'demo'],
    ['docentes/d02', 'demo'],
  ]) {
    setStage(stage);
    const query =
      stage !== 'demo'
        ? 'fuente=moodle&periodo=p02'
        : path.startsWith('docentes')
          ? 'fuente=simulada&periodo=p01&corte=c01&grupo=todos'
          : demo;
    await page.goto(origin + '/' + path + '?' + query);
    await expect(values).toHaveCount(6);
    if (stage === 'empty') await expect(values).toHaveText(Array(6).fill('Por confirmar'));
    if (stage === 'complete')
      await expect(values).toHaveText(['2', 'Por confirmar', '3', '2', '1', 'Por confirmar']);
    if (path === 'docentes/d02') await expect(values.last()).toHaveText('0');
    await page.evaluate(() => document.fonts.ready);
    for (const width of widths) {
      await page.setViewportSize({ width, height: 900 });
      const name = path.replace('/', '-') + '-' + stage + '-' + width;
      if (dir) await grid.screenshot({ path: join(dir, name + '.png'), animations: 'disabled' });
      const failures = await grid.evaluate((element) => {
        const errors = [];
        const columns = new Set(
          [...element.children].map((card) => card.getBoundingClientRect().left),
        );
        if (innerWidth === 320 && columns.size !== 1) errors.push('Se esperaba una columna');
        if (document.documentElement.scrollWidth > innerWidth) errors.push('Página');
        for (const card of element.children) {
          const bounds = card.getBoundingClientRect();
          const range = document.createRange();
          for (const child of card.children) {
            range.selectNodeContents(child);
            const outside = [...range.getClientRects()].some(
              (r) =>
                r.left < bounds.left - 1 ||
                r.right > bounds.right + 1 ||
                r.top < bounds.top - 1 ||
                r.bottom > bounds.bottom + 1,
            );
            if (
              outside ||
              child.scrollWidth > child.clientWidth + 1 ||
              child.scrollHeight > child.clientHeight + 1
            )
              errors.push(child.textContent.trim());
          }
        }
        return errors;
      });
      assert.deepEqual(failures, [], name + ': ' + failures.join(', '));
    }
  }

  setStage('complete');
  await page.goto(origin + '/docentes?fuente=moodle&periodo=p02');
  const table = page.getByRole('table', { name: 'Seguimiento docente' });
  const deadlines = table.getByRole('cell', { name: 'Sin criterio de plazo', exact: true });
  await expect(deadlines).toHaveCount(2);
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    if (dir) await table.screenshot({ path: join(dir, 'plazos-' + width + '.png') });
    assert.ok(
      await deadlines.evaluateAll((cells) =>
        cells.every(
          (cell) =>
            cell.scrollWidth <= cell.clientWidth + 1 && cell.scrollHeight <= cell.clientHeight + 1,
        ),
      ),
      'Plazos a ' + width + ' px',
    );
  }
}
