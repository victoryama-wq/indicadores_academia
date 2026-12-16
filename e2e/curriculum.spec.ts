import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { resolve } from 'node:path';
import { populationSample } from '../src/app/core/reporting/population-fixtures';

test('Catálogo de prueba independiente por ciclo, relectura y rechazo sin pérdida', async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto('/reportes');
  await page.getByRole('combobox', { name: 'Perfil simulado' }).click();
  await page.getByRole('option', { name: 'Sistemas', exact: true }).click();
  await page.goto('/admin/insumos?periodo=p02');
  const card = page.getByTestId('input-catalogo');
  const file = card.getByLabel('Archivo de Catálogo');
  const validate = card.getByRole('button', { name: 'Validar archivo' });
  const activate = card.getByRole('button', { name: 'Activar simulación' });
  const version = card.getByTestId('current-version');
  const select = async () => {
    await file.setInputFiles(resolve('public/catalogo-ficticio.xlsx'));
    await expect(validate).toBeEnabled();
    await validate.focus();
    await page.keyboard.press('Enter');
    await expect(card).toContainText('3 filas revisadas');
    await expect(card).toContainText('DI-001 · 007');
    await expect(activate).toBeEnabled();
    await page.keyboard.press('Tab');
    await expect(activate).toBeFocused();
    await page.keyboard.press('Enter');
  };
  await expect(card.getByRole('link', { name: /Descargar catálogo/ })).toHaveAttribute(
    'href',
    '/catalogo-ficticio.xlsx',
  );
  await select();
  await expect(version).toHaveText('Versión vigente: 1');
  await page.reload();
  await expect(card).toContainText('Edición de prueba DEMO-1');
  await select();
  await expect(card).toContainText('Usa una edición posterior');
  await expect(version).toHaveText('Versión vigente: 1');
  await file.setInputFiles(resolve('docs/ejemplos-insumos/saeko-27-1-ficticio.xlsx'));
  await validate.click();
  await expect(card).toContainText('17 encabezados');
  await expect(activate).toBeDisabled();
  expect(
    (await new AxeBuilder({ page }).include('[data-testid="input-catalogo"]').analyze()).violations,
  ).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(version).toHaveText('Versión vigente: 1');
  await page.goto('/admin/insumos?periodo=p01');
  await expect(card).toContainText('Sin versión vigente');
});
test('Saeko descarta campos extra antes de previsualizar o guardar', async ({ page }) => {
  await page.goto('/reportes');
  await page.getByRole('combobox', { name: 'Perfil simulado' }).click();
  await page.getByRole('option', { name: 'Sistemas', exact: true }).click();
  await page.goto('/admin/insumos?periodo=p02');
  const card = page.getByTestId('input-saeko');
  const batch = populationSample('saeko', 'p02');
  const marker = 'CAMPO-FICTICIO-NO-PERMITIDO';
  await card.locator('input[type=file]').setInputFiles({
    name: 'extra.json',
    mimeType: 'application/json',
    buffer: Buffer.from(
      JSON.stringify({ ...batch, filas: [{ ...batch.filas[0], extra: marker }] }),
    ),
  });
  await card.getByRole('button', { name: 'Validar archivo' }).click();
  await expect(card).toContainText('campos no admitidos');
  await expect(card).not.toContainText(marker);
  await expect(card.getByRole('button', { name: 'Activar simulación' })).toBeDisabled();
  expect(await page.evaluate(() => JSON.stringify(sessionStorage))).not.toContain(marker);
});
