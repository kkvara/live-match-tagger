import { test, expect, type Page } from '@playwright/test'

const button = (page: Page, name: string) =>
  page.getByRole('button', { name, exact: true })
const field = (page: Page, name: string) =>
  page.getByLabel(name, { exact: true })

test('campionati separati, distinta, note storiche ed export', async ({
  page,
}) => {
  test.setTimeout(90000)
  page.setDefaultTimeout(25000)
  const click = (name: string) => button(page, name).click()
  await page.goto('./')
  await click('Squadre')
  for (const name of ['Minor League', 'OldStyle League']) {
    await click('Nuovo campionato')
    await field(page, 'Nome campionato').fill(name)
    await click('Salva campionato')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  for (const name of ['LifeIsSoccer', 'Aversa FC']) {
    await click('Nuova squadra')
    await field(page, 'Nome squadra').fill(name)
    await click('Salva squadra')
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  await field(page, 'Giocatore').fill('Polare Manuel')
  await click('Aggiungi giocatore')
  await expect(button(page, 'Modifica Polare Manuel')).toBeVisible()
  await click('Duplica in un altro campionato')
  await click('Salva squadra')
  await expect(page.locator('.teamrow')).toHaveCount(1)
  await click('Modifica Polare Manuel')
  await field(page, 'Numero').fill('55')
  await click('Salva giocatore')
  await expect(page.locator('.rosterrow')).toContainText('55')
  await click('Live')
  await click('Nuova partita')
  await expect(
    page.getByRole('combobox', { name: 'Squadra di casa' }).locator('option'),
  ).toHaveCount(3)
  await click('Prepara partita')
  await click('Avvia')
  await click('Apri distinta')
  await click('Modifica Polare Manuel')
  await expect(field(page, 'Numero')).toHaveValue('')
  await field(page, 'Numero').fill('9')
  await click('Rosso')
  await click('Scarpe')
  await field(page, 'Nota per questa partita').pressSequentially('rosse')
  await click('Salva in distinta')
  await expect(page.locator('.identifier')).toContainText('🔴 Scarpe rosse')
  await click('Chiudi')
  await click('Distinta')
  await click('Aggiungi a LifeIsSoccer')
  await field(page, 'Cognome').fill('Di Blasio')
  await field(page, 'Nome').fill('Dario')
  await click('Salva in distinta')
  await expect(page.locator('.identity strong').first()).toHaveText('Di Blasio')
  await click('Gol')
  await click('Aversa FC · 9 Polare Manuel')
  await click('Conferma evento')
  await expect(page.locator('.entry').first()).toContainText(
    'Gol Aversa FC - Polare Manuel',
  )
  await click('Esporta capitoli YouTube')
  await expect(page.getByLabel('Anteprima del testo')).toHaveValue(
    /^LifeIsSoccer - Aversa FC \| OldStyle League\n\n\d+:\d+ Gol Aversa FC - Polare Manuel$/,
  )
  await click('Chiudi')
  await click('Nuova partita')
  page.once('dialog', (d) => d.accept())
  await click('Prepara partita')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.reload()
  await expect(button(page, 'Distinta')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.locator('.identifier')).toHaveCount(0)
  await click('Archivio')
  await page
    .getByRole('combobox', { name: 'Campionato' })
    .selectOption({ label: 'Minor League' })
  await expect(page.locator('.matchrow')).toHaveCount(0)
  await page
    .getByRole('combobox', { name: 'Campionato' })
    .selectOption({ label: 'OldStyle League' })
  await page.locator('.matchrow').last().click()
  await expect(page.locator('.identifier')).toContainText('Scarpe rosse')
  page.once('dialog', (d) => d.accept())
  await click('Apri in Live')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(page.locator('.identifier')).toContainText('Scarpe rosse')
})
