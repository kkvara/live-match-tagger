import { test, expect, type Page } from '@playwright/test'
const btn = (p: Page, name: string) =>
  p.getByRole('button', { name, exact: true })
async function demo(p: Page) {
  await p.goto('/')
  await btn(p, 'Nuova partita').click()
  await btn(p, 'Usa le squadre di esempio').click()
  await expect(btn(p, 'Casa Portici')).toBeVisible()
}
async function adjust(p: Page, t: string) {
  await btn(p, 'Correggi minutaggio').click()
  await p.getByLabel('Tempo della diretta').fill(t)
  await btn(p, 'Salva minutaggio').click()
}
test('giocatore sconosciuto, cambio squadra, esportazione e attribuzione successiva', async ({
  page,
}) => {
  await demo(page)
  await btn(page, 'Avvia').click()
  await btn(page, 'Pausa').click()
  await adjust(page, '24:38')
  await btn(page, 'Gol').click()
  await btn(page, 'Giocatore sconosciuto').click()
  await btn(page, 'Ospiti Lifeissoccer').click()
  await expect(btn(page, 'Conferma evento')).toBeDisabled()
  await btn(page, 'Giocatore sconosciuto').click()
  await btn(page, 'Conferma evento').click()
  await expect(page.locator('.entry').first()).toContainText(
    'Gol Lifeissoccer - Giocatore sconosciuto',
  )
  await page.reload()
  await btn(page, 'Esporta capitoli YouTube').click()
  await expect(page.getByLabel('Anteprima del testo')).toHaveValue(
    '00:00 Inizio diretta\n24:23 Gol Lifeissoccer - Giocatore sconosciuto',
  )
  await btn(page, 'Chiudi').click()
  await page.locator('.entry').first().click()
  const player = page.getByRole('combobox', { name: 'Giocatore', exact: true })
  await expect(player).toHaveValue('unknown')
  await player.selectOption({ label: '7 · Greco' })
  await btn(page, 'Salva modifiche').click()
  await expect(page.locator('.entry').first()).toContainText(
    'Gol Lifeissoccer - Greco',
  )
  await expect(page.locator('.entry').first()).toContainText('24:23')
})
test('diretta, quattro tocchi, anticipo, correzione, recupero e TXT', async ({
  page,
}) => {
  await demo(page)
  await btn(page, 'Avvia').click()
  await btn(page, 'Pausa').click()
  await adjust(page, '24:38')
  await btn(page, 'Casa Portici').click()
  await btn(page, 'Gol').click()
  await btn(page, '8 Rossi').click()
  await btn(page, 'Conferma evento').dblclick({ delay: 0 })
  await expect(page.locator('.entry')).toHaveCount(2)
  await expect(page.locator('.entry').first()).toContainText('24:23')
  await expect(btn(page, 'Conferma evento')).toBeDisabled()
  await btn(page, 'Tiro').click()
  await btn(page, '8 Rossi').click()
  await btn(page, 'Ospiti Lifeissoccer').click()
  await expect(btn(page, '8 Rossi')).toHaveCount(0)
  await expect(btn(page, 'Conferma evento')).toBeDisabled()
  await page.reload()
  await expect(page.locator('.clockdigits')).toHaveText('24:38')
  await expect(page.locator('.entry')).toHaveCount(2)
  await page.locator('.entry').first().click()
  await page.getByLabel('Minutaggio del capitolo').fill('24:10')
  await btn(page, 'Salva modifiche').click()
  await btn(page, 'Esporta capitoli YouTube').click()
  await expect(page.getByLabel('Anteprima del testo')).toHaveValue(
    '00:00 Inizio diretta\n24:10 Gol Portici - Rossi',
  )
  const dl = page.waitForEvent('download')
  await btn(page, 'Scarica TXT').click()
  expect((await dl).suggestedFilename()).toMatch(/\.txt$/)
})
test('crea squadre e rose, rifiuta doppioni, conserva le copie storiche', async ({
  page,
}) => {
  await page.goto('/')
  await btn(page, 'Squadre').click()
  for (const [team, player] of [
    ['Casa FC', 'Rossi'],
    ['Ospiti FC', 'Greco'],
  ]) {
    await btn(page, 'Nuova squadra').click()
    await page.getByLabel('Nome squadra').fill(team)
    await btn(page, 'Salva squadra').click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.locator('.sectionhead h2').last()).toHaveText(team)
    await page.getByLabel('Numero', { exact: true }).fill('8')
    await page.getByLabel('Giocatore', { exact: true }).fill(player)
    await btn(page, 'Aggiungi giocatore').click()
    await expect(page.locator('.rosterrow')).toContainText(player)
  }
  await page.getByLabel('Numero', { exact: true }).fill('8')
  await page.getByLabel('Giocatore', { exact: true }).fill('Duplicato')
  await btn(page, 'Aggiungi giocatore').click()
  await expect(page.getByRole('alert')).toContainText('già assegnato')
  await btn(page, 'Live').click()
  await btn(page, 'Nuova partita').click()
  await btn(page, 'Prepara partita').click()
  await btn(page, 'Avvia').click()
  await btn(page, 'Gol').click()
  await btn(page, '8 Rossi').click()
  await btn(page, 'Conferma evento').click()
  await btn(page, 'Squadre').click()
  await btn(page, 'Modifica Rossi').click()
  await page.getByLabel('Giocatore', { exact: true }).fill('Nome nuovo')
  await btn(page, 'Salva giocatore').click()
  await page.once('dialog', (d) => d.accept())
  await btn(page, 'Elimina squadra').click()
  await btn(page, 'Archivio').click()
  await page.getByLabel('Cerca per squadra').fill('Casa FC')
  await page.locator('.matchrow').click()
  await expect(page.locator('.entry').first()).toContainText(
    'Gol Casa FC - Rossi',
  )
})
test('cache offline, ripristino del timer dopo la chiusura della scheda', async ({
  page,
  context,
}) => {
  await demo(page)
  await btn(page, 'Avvia').click()
  await adjust(page, '01:00:05')
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => true))
  await page.reload()
  await expect
    .poll(() => page.evaluate(() => !!navigator.serviceWorker.controller))
    .toBeTruthy()
  const url = page.url(),
    other = await context.newPage()
  await page.close()
  await context.setOffline(true)
  await other.goto(url)
  await expect(other.locator('.clockdigits')).toHaveText(/01:00:\d{2}/)
  await btn(other, 'Pausa').click()
  await btn(other, 'Tiro').click()
  await btn(other, '7 Romano').click()
  await btn(other, 'Conferma evento').click()
  await expect(other.locator('.entry').first()).toContainText(
    'Tiro Portici - Romano',
  )
})
test('21 eventi, capitolo generale, archivio completo, backup con conferma', async ({
  page,
}) => {
  await demo(page)
  await btn(page, 'Avvia').click()
  await btn(page, 'Pausa').click()
  await adjust(page, '00:45')
  for (let i = 0; i < 20; i++) {
    await btn(page, 'Tiro').click()
    await btn(page, '1 Esposito').click()
    await btn(page, 'Conferma evento').click()
  }
  await btn(page, 'Evento generale').click()
  await page
    .getByRole('combobox', { name: 'Capitolo', exact: true })
    .selectOption('Fine primo tempo')
  await btn(page, 'Registra capitolo').click()
  await expect(page.locator('.entry')).toHaveCount(20)
  await expect(page.locator('.entry').first()).toContainText('00:45')
  await btn(page, 'Impostazioni').click()
  const ready = page.waitForEvent('download')
  await btn(page, 'Esporta JSON').click()
  const file = await ready
  const loc = await file.path()
  expect(loc).toBeTruthy()
  await page.getByLabel('Backup JSON').setInputFiles({
    name: 'err.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{"version":99}'),
  })
  await expect(page.getByRole('alert')).toBeVisible()
  page.once('dialog', (d) => d.dismiss())
  await page.getByLabel('Backup JSON').setInputFiles(loc!)
  await btn(page, 'Chiudi').click()
  await btn(page, 'Annulla ultimo evento').click()
  await btn(page, 'Impostazioni').click()
  page.once('dialog', (d) => d.accept())
  await page.getByLabel('Backup JSON').setInputFiles(loc!)
  await btn(page, 'Chiudi').click()
  await btn(page, 'Archivio').click()
  await page.locator('.matchrow').click()
  await expect(page.locator('.entry')).toHaveCount(22)
})
