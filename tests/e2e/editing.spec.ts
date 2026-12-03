import { test, expect } from '@playwright/test'
test('copia capitoli, modifica ed elimina evento, reset, protezione sessione', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'I permessi espliciti degli appunti sono verificati su Chromium.',
  )
  const b = (n: string) => page.getByRole('button', { name: n, exact: true })
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('./')
  await b('Nuova partita').click()
  await b('Usa le squadre di esempio').click()
  await b('Avvia').click()
  await b('Stop').click()
  await b('Riprendi').click()
  await b('Pausa').click()
  await b('Correggi minutaggio').click()
  await page.getByLabel('Tempo della diretta').fill('01:00:40')
  await b('Salva minutaggio').click()
  await b('Casa Portici').click()
  await b('Gol').click()
  await b('8 Rossi').click()
  await b('Conferma evento').click()
  await b('Esporta capitoli YouTube').click()
  await b('Copia capitoli').click()
  await expect(b('Copiato')).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain(
    '01:00:25 Gol Portici - Rossi',
  )
  await b('Chiudi').click()
  page.once('dialog', (d) => d.accept())
  await b('Reset').click()
  await expect(page.locator('.clockdigits')).toHaveText('00:00')
  await expect(page.locator('.entry')).toHaveCount(1)
  await page.locator('.entry').first().click()
  await page
    .getByRole('combobox', { name: 'Squadra', exact: true })
    .selectOption({ label: 'Lifeissoccer' })
  await page
    .getByRole('combobox', { name: 'Giocatore', exact: true })
    .selectOption({ label: '7 · Greco' })
  await page
    .getByRole('combobox', { name: 'Azione', exact: true })
    .selectOption('Parata')
  await b('Salva modifiche').click()
  await expect(page.locator('.entry').first()).toContainText(
    'Parata Lifeissoccer - Greco',
  )
  await page.locator('.entry').first().click()
  page.once('dialog', (d) => d.accept())
  await b('Elimina evento').click()
  await expect(page.locator('.entry')).toHaveCount(0)
  await b('Nuova partita').click()
  page.once('dialog', (d) => d.dismiss())
  await b('Prepara partita').click()
  await b('Chiudi').click()
  await expect(page.locator('.entry')).toHaveCount(0)
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBeTruthy()
})
