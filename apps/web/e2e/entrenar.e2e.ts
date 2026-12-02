import { expect, test, type Page } from '@playwright/test'
import { DEPORTISTA, iniciarSesion } from './sesion.ts'

const RUTINA = 'Ficha de entrenamiento – 3 días'

/** Cierra una sesión que haya quedado abierta (por ejemplo, de una corrida que falló a la mitad). */
async function cerrarSesionAbierta(page: Page) {
  const empezar = page.getByRole('button', { name: 'Empezar a entrenar' })
  const terminar = page.getByRole('button', { name: 'Terminar sesión' })
  await expect(empezar.or(terminar)).toBeVisible()
  if (await empezar.isVisible()) return
  await terminar.click()
  await page.getByRole('button', { name: 'Sí, terminar sesión' }).click()
  await expect(empezar).toBeVisible()
}

test('el deportista entra, ve su rutina y registra una serie', async ({ page }) => {
  await iniciarSesion(page, DEPORTISTA)

  const navegacion = page.getByRole('navigation', { name: 'Navegación principal' })

  await test.step('ve su rutina', async () => {
    await navegacion.getByRole('link', { name: 'Rutina', exact: true }).click()
    await expect(page.getByRole('heading', { name: RUTINA })).toBeVisible()
    await expect(page.getByRole('region', { name: 'Día 1' })).toContainText('Sentadilla')
  })

  await test.step('empieza a entrenar', async () => {
    await navegacion.getByRole('link', { name: 'Entrenar', exact: true }).click()
    await cerrarSesionAbierta(page)
    await expect(page.getByRole('heading', { name: RUTINA })).toBeVisible()
    await page.getByRole('button', { name: 'Empezar a entrenar' }).click()
  })

  await test.step('registra la primera serie', async () => {
    const progreso = page.getByRole('progressbar', { name: 'Series completadas' })
    await expect(progreso).toHaveAttribute('aria-valuenow', '0')
    await page.getByRole('button', { name: 'Registrar serie 1' }).click()

    // La serie queda confirmada por el API y la siguiente se abre.
    await expect(page.getByText('Registrada')).toBeAttached()
    await expect(page.getByRole('button', { name: 'Corregir serie 1' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Registrar serie 2' })).toBeVisible()
    await expect(progreso).toHaveAttribute('aria-valuenow', '1')
  })

  await test.step('termina la sesión', async () => {
    await page.getByRole('button', { name: 'Terminar sesión' }).click()
    await page.getByRole('button', { name: 'Sí, terminar sesión' }).click()
    await expect(page.getByRole('status').filter({ hasText: '¡Sesión terminada!' })).toContainText('Registraste 1 serie')
  })
})
