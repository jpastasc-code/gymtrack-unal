import { expect, type Page } from '@playwright/test'

/** Contraseña de los usuarios de prueba que siembra `pnpm demo` (SEED_PASSWORD). */
const CONTRASENA_DEMO = 'gymtrack-demo'

/** Usuario del seed con evaluación y rutina vigente. */
export const DEPORTISTA = 'deportista@gymtrack.test'

/** Inicia sesión por la pantalla de login, como lo haría la persona. */
export async function iniciarSesion(page: Page, correo: string) {
  await page.goto('/login')
  await page.getByLabel('Correo institucional').fill(correo)
  await page.getByLabel('Contraseña').fill(CONTRASENA_DEMO)
  await page.getByRole('button', { name: 'Iniciar sesión' }).click()
  await expect(page).not.toHaveURL(/\/login/)
}
