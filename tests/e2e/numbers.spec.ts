import { test, expect } from '@playwright/test'

test('numeri distinti per partita e rosa salvata', async ({ page }) => {
  const click = (name: string) => page.getByRole('button', { name, exact: true }).click()
  await page.goto('./')
  await click('Nuova partita')
  await click('Usa le squadre di esempio')
  await click('Distinta')
  const edit = async (value: string, button: string) => {
    await click('Modifica Esposito')
    await page.getByLabel('Numero', { exact: true }).fill(value)
    await click(button)
    await expect(page.getByRole('dialog')).toHaveCount(0)
  }
  const checkTeam = async (value: string) => {
    await click('Squadre')
    await page.locator('.teamrow').filter({ hasText: 'Portici' }).first().click()
    await expect(page.locator('.rosterrow').filter({ hasText: 'Esposito' }).locator('.shirt')).toHaveText(value)
    await click('Live')
  }
  await edit('22', 'Salva in distinta')
  await checkTeam('1')
  await edit('0', 'Salva anche in Squadre')
  await checkTeam('0')
  await edit('23', 'Salva in distinta')
  page.once('dialog', dialog => dialog.accept())
  await click('Salva tutti i numeri di Portici in Squadre')
  await expect(page.getByText(/Numeri salvati in Squadre/)).toBeVisible()
  await checkTeam('23')
})
