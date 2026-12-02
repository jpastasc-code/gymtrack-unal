/**
 * `pnpm demo:aforo`: simula gente entrando y saliendo del gimnasio para mostrar el aforo en vivo.
 *
 * Corre aparte de `pnpm demo`, en otra terminal, contra la misma base de datos de la demo.
 * Crea personas simuladas, les da una reserva en la franja actual y abre o cierra sus accesos
 * cada pocos segundos. El aforo sube y baja pasando por BAJO, MEDIO y ALTO.
 * Con Ctrl+C borra todo lo simulado. `pnpm demo:aforo limpiar` solo borra.
 *
 * Opciones: --min 4 --max 26 --cada 4 (segundos entre cambios).
 */
import { createRequire } from 'node:module'
import { fileURLToPath } from 'node:url'
import { parseArgs } from 'node:util'

const RAIZ = fileURLToPath(new URL('../../', import.meta.url))
const { Client } = createRequire(`${RAIZ}apps/api/package.json`)('pg')
const BD_DOCKER = 'postgresql://postgres:postgres@127.0.0.1:54329/gymtrack_demo'
const CORREO = '@aforo.simulado.test'
const PERSONAS = 30

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    min: { type: 'string', default: '4' },
    max: { type: 'string', default: '26' },
    cada: { type: 'string', default: '4' },
  },
})
const MIN = Number(values.min)
const MAX = Math.min(Number(values.max), PERSONAS)
const CADA_MS = Number(values.cada) * 1000

const url = process.env.DEMO_DATABASE_URL ?? BD_DOCKER
if (/supabase\.(co|com)/.test(url)) {
  console.error('Este simulador solo corre contra la base de la demo, nunca contra Supabase.')
  process.exit(1)
}
const bd = new Client({ connectionString: url })
await bd.connect()
const consulta = async (sql, params) => (await bd.query(sql, params)).rows

// Fecha, hora y día ISO en Colombia, calculados por PostgreSQL.
const AHORA = `(now() AT TIME ZONE 'America/Bogota')`

/** Borra las personas simuladas (sus reservas y accesos se van en cascada) y la franja temporal. */
async function limpiar() {
  const borradas = await consulta(`DELETE FROM usuario WHERE correo LIKE $1 RETURNING id`, [`%${CORREO}`])
  if (franjasTemporales.length) await consulta(`DELETE FROM franja_gimnasio WHERE id = ANY($1)`, [franjasTemporales])
  console.log(`Listo: se borraron ${borradas.length} personas simuladas y sus accesos.`)
}

const franjasTemporales = []
if (positionals[0] === 'limpiar') {
  await limpiar()
  await bd.end()
  process.exit(0)
}

// ── Personas simuladas ───────────────────────────────────────────────────────
for (let i = 1; i <= PERSONAS; i++) {
  const n = String(i).padStart(2, '0')
  await consulta(
    `INSERT INTO usuario (id, documento, correo, nombres, apellidos, actualizado_en)
     VALUES (gen_random_uuid(), $1, $2, 'Persona', $3, now())
     ON CONFLICT (correo) DO NOTHING`,
    [`SIM-AFORO-${n}`, `persona${n}${CORREO}`, `Simulada ${n}`],
  )
}
const personas = (await consulta(`SELECT id FROM usuario WHERE correo LIKE $1`, [`%${CORREO}`])).map((u) => u.id)

/** Franja en curso; si el gimnasio está cerrado a esta hora, crea una temporal (inactiva). */
async function franjaActual() {
  const [franja] = await consulta(
    `SELECT id, cupo_maximo FROM franja_gimnasio
     WHERE dia_semana = extract(isodow FROM ${AHORA})
       AND hora_inicio <= ${AHORA}::time AND hora_fin > ${AHORA}::time
     ORDER BY cupo_maximo DESC LIMIT 1`,
  )
  if (franja) return franja
  const [creada] = await consulta(
    `INSERT INTO franja_gimnasio (id, dia_semana, hora_inicio, hora_fin, cupo_maximo, activa)
     VALUES (gen_random_uuid(), extract(isodow FROM ${AHORA}),
             date_trunc('hour', ${AHORA})::time,
             LEAST(date_trunc('hour', ${AHORA}) + interval '1 hour', date_trunc('day', ${AHORA}) + interval '23:59:59')::time,
             30, false)
     RETURNING id, cupo_maximo`,
  )
  franjasTemporales.push(creada.id)
  console.log('El gimnasio está cerrado a esta hora: creé una franja temporal de 30 cupos.')
  return creada
}

/** Personas simuladas dentro de la franja actual. Cierra las que quedaron de otra franja. */
async function adentro(franjaId) {
  await consulta(
    `DELETE FROM reserva_gimnasio r USING registro_acceso a
     WHERE a.reserva_id = r.id AND a.usuario_id = ANY($1) AND a.salida IS NULL
       AND NOT (r.franja_id = $2 AND r.fecha = ${AHORA}::date)`,
    [personas, franjaId],
  )
  await consulta(`UPDATE registro_acceso SET salida = now() WHERE salida IS NULL AND usuario_id = ANY($1) AND reserva_id IS NULL`, [personas])
  return (await consulta(`SELECT usuario_id FROM registro_acceso WHERE salida IS NULL AND usuario_id = ANY($1)`, [personas])).map((a) => a.usuario_id)
}

async function entrar(usuarioId, franjaId) {
  const [reserva] = await consulta(
    `INSERT INTO reserva_gimnasio (id, usuario_id, franja_id, fecha) VALUES (gen_random_uuid(), $1, $2, ${AHORA}::date) RETURNING id`,
    [usuarioId, franjaId],
  )
  await consulta(`INSERT INTO registro_acceso (id, usuario_id, reserva_id) VALUES (gen_random_uuid(), $1, $2)`, [usuarioId, reserva.id])
}

/** Sale y libera el cupo: borra la reserva (el acceso queda cerrado, sin reserva). */
async function salir(usuarioId) {
  await consulta(
    `WITH cerrado AS (UPDATE registro_acceso SET salida = now() WHERE usuario_id = $1 AND salida IS NULL RETURNING reserva_id)
     DELETE FROM reserva_gimnasio WHERE id IN (SELECT reserva_id FROM cerrado)`,
    [usuarioId],
  )
}

// ── Bucle: el aforo camina hacia una meta que cambia cada cierto tiempo ──────
const azar = (a, b) => a + Math.floor(Math.random() * (b - a + 1))
const mezclar = (lista) => [...lista].sort(() => Math.random() - 0.5)
let meta = azar(MIN, MAX)
let pasos = 0
let deteniendo = false

async function paso() {
  const franja = await franjaActual()
  const dentro = await adentro(franja.id)
  if (++pasos % 8 === 0 || dentro.length === meta) meta = azar(MIN, MAX)
  const cambio = Math.sign(meta - dentro.length) * Math.min(Math.abs(meta - dentro.length), azar(1, 3))
  if (cambio > 0) {
    const afuera = mezclar(personas.filter((p) => !dentro.includes(p))).slice(0, cambio)
    for (const p of afuera) await entrar(p, franja.id)
  } else {
    for (const p of mezclar(dentro).slice(0, -cambio)) await salir(p)
  }
  const total = (await consulta(
    `SELECT count(*)::int AS n FROM registro_acceso a JOIN reserva_gimnasio r ON r.id = a.reserva_id
     WHERE a.salida IS NULL AND r.estado = 'CONFIRMADA' AND r.fecha = ${AHORA}::date AND r.franja_id = $1`,
    [franja.id],
  ))[0].n
  const hora = new Date().toLocaleTimeString('es-CO', { timeZone: 'America/Bogota' })
  console.log(`[${hora}] aforo ${total}/${franja.cupo_maximo}  (${cambio >= 0 ? '+' : ''}${cambio}, meta ${meta})`)
}

async function detener() {
  if (deteniendo) return
  deteniendo = true
  console.log('\nDeteniendo la simulación…')
  await limpiar()
  await bd.end()
  process.exit(0)
}
process.on('SIGINT', detener)
process.on('SIGTERM', detener)

console.log(`Simulando el aforo entre ${MIN} y ${MAX} personas, un cambio cada ${CADA_MS / 1000} s. Ctrl+C para terminar y borrar lo simulado.`)
while (!deteniendo) {
  try {
    await paso()
  } catch (error) {
    if (!deteniendo) console.error('Error en la simulación:', error.message)
  }
  await new Promise((r) => setTimeout(r, CADA_MS))
}
