import { expect, test } from '@playwright/test'
import { DEPORTISTA, iniciarSesion } from './sesion.ts'

test('el deportista reserva una franja libre de la cancha y la cancela', async ({ page }) => {
  await iniciarSesion(page, DEPORTISTA)

  await page.getByRole('navigation', { name: 'Navegación principal' }).getByRole('link', { name: 'Reservas', exact: true }).click()
  await page.getByRole('link', { name: /Cancha sintética/ }).click()
  await expect(page.getByRole('heading', { name: 'Mis reservas' })).toBeVisible()

  // La semana siguiente siempre tiene franjas que no han pasado, sea el día que sea.
  await page.getByRole('button', { name: 'Semana siguiente' }).click()
  // "Semana anterior" solo se habilita cuando ya cargó una semana que no es la actual.
  await expect(page.getByRole('button', { name: 'Semana anterior' })).toBeEnabled()
  const franja = page.getByRole('button', { name: /^Reservar / }).first()

  let reserva = ''
  await test.step('reserva la primera franja libre', async () => {
    await franja.click()
    await page.getByRole('alertdialog', { name: 'Confirmar reserva' }).getByRole('button', { name: 'Sí, reservar' }).click()

    const exito = page.getByRole('status').filter({ hasText: 'Listo, la cancha es tuya el' })
    await expect(exito).toBeVisible()
    // "Listo, la cancha es tuya el miércoles 28 de octubre de 14:00 a 15:00."
    reserva = (await exito.textContent())!.replace('Listo, la cancha es tuya el ', '').replace(/\.$/, '')
  })

  await test.step('la ve en sus reservas y la cancela', async () => {
    const cancelar = page.getByRole('button', { name: `Cancelar tu reserva del ${reserva}` })
    await expect(cancelar).toBeVisible()
    await cancelar.click()
    await page.getByRole('alertdialog', { name: 'Confirmar cancelación' }).getByRole('button', { name: 'Sí, cancelar' }).click()

    await expect(page.getByRole('status').filter({ hasText: 'Reserva cancelada' })).toContainText(reserva)
    await expect(cancelar).toHaveCount(0)
  })
})
