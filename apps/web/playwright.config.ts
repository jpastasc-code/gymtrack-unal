import { defineConfig, devices } from '@playwright/test'

/**
 * Pruebas E2E de los flujos principales (GYMM-36) contra la app completa en modo demo:
 * base de datos, simulador de auth, API y web (ver `pnpm demo` en el README).
 *
 * Si la demo ya está corriendo en tu computador, la reutiliza; si no, la levanta.
 * Los archivos se llaman *.e2e.ts para que Vitest no los tome como pruebas unitarias.
 */
const CI = !!process.env.CI

export default defineConfig({
  testDir: './e2e',
  testMatch: '**/*.e2e.ts',
  // Los flujos comparten la base de la demo: uno a la vez para que no se pisen.
  workers: 1,
  fullyParallel: false,
  forbidOnly: CI,
  retries: CI ? 1 : 0,
  timeout: 60_000,
  reporter: CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:5173',
    locale: 'es-CO',
    timezoneId: 'America/Bogota',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  // Primero el celular: un Android de 412 px, cerca de los 390 px del sistema de diseño.
  projects: [{ name: 'celular', use: { ...devices['Pixel 7'] } }],
  webServer: {
    command: 'pnpm demo',
    cwd: '../..',
    // La salud del API a través del proxy de la web: la web sola arranca antes que el API.
    url: 'http://localhost:5173/api/health',
    // En el CI la demo se levanta en un paso aparte (ver .github/workflows/ci.yml).
    reuseExistingServer: true,
    // La primera vez la demo aplica migraciones y seed antes de levantar el API.
    timeout: 300_000,
    stdout: 'pipe',
  },
})
