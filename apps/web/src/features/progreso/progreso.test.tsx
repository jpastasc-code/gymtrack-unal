import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EVALUACION_INICIAL, renderApp, simularApi } from '../../test/renderApp'
import { crearSupabaseFalso } from '../../test/supabaseFalso'
import type { EjercicioConHistorico, HistoricoEjercicio } from './api'

const supabaseFalso = vi.hoisted(() => ({ actual: null as ReturnType<typeof crearSupabaseFalso> | null }))
vi.mock('../../lib/supabase', async () => {
  const { crearSupabaseFalso } = await import('../../test/supabaseFalso')
  supabaseFalso.actual = crearSupabaseFalso()
  return { supabase: supabaseFalso.actual }
})

beforeEach(() => {
  supabaseFalso.actual!.reiniciar()
  supabaseFalso.actual!.conSesion()
})

const SENTADILLA = { id: 'e1', nombre: 'Sentadilla', grupoMuscular: 'CUADRICEPS' as const }
const LUNES = '2026-11-02T13:00:00.000Z'
const JUEVES = '2026-11-05T13:00:00.000Z'

const LISTA: EjercicioConHistorico[] = [
  { ejercicio: SENTADILLA, sesiones: 2, ultimaFecha: JUEVES, mejorMarca: { cargaKg: 50, repeticiones: 8, fecha: JUEVES } },
  {
    ejercicio: { id: 'e2', nombre: 'Flexiones', grupoMuscular: 'PECHO' },
    sesiones: 1,
    ultimaFecha: LUNES,
    mejorMarca: { cargaKg: 0, repeticiones: 20, fecha: LUNES },
  },
]

const HISTORICO: HistoricoEjercicio = {
  ejercicio: SENTADILLA,
  mejorMarca: { sesionId: 's2', numeroSerie: 1, cargaKg: 50, repeticiones: 8, fecha: JUEVES },
  sesiones: [
    {
      sesionId: 's2',
      fecha: JUEVES,
      series: [
        { numeroSerie: 1, cargaKg: 50, repeticiones: 8 },
        { numeroSerie: 2, cargaKg: 50, repeticiones: 6 },
      ],
    },
    { sesionId: 's1', fecha: LUNES, series: [{ numeroSerie: 1, cargaKg: 42.5, repeticiones: 12 }] },
  ],
}

const json = (datos: unknown, status = 200) => new Response(JSON.stringify(datos), { status })

/** Simula el API y responde las rutas de /api/progreso con `respuestas`. */
function simularProgreso(respuestas: Record<string, () => Response>, opciones: Parameters<typeof simularApi>[0] = {}) {
  const fetchMock = simularApi(opciones)
  const normal = fetchMock.getMockImplementation()!
  fetchMock.mockImplementation(async (entrada, init) => {
    const respuesta = respuestas[new URL(String(entrada)).pathname]
    return respuesta ? respuesta() : normal(entrada, init)
  })
}

describe('histórico por ejercicio (GYMM-31)', () => {
  it('lista mis ejercicios con su mejor marca y abre el histórico de uno', async () => {
    simularProgreso({
      '/api/progreso/ejercicios': () => json(LISTA),
      '/api/progreso/ejercicios/e1': () => json(HISTORICO),
    })
    renderApp('/progreso')

    const lista = await screen.findByRole('list', { name: 'Ejercicios con histórico' })
    expect(within(lista).getByText('50 kg × 8')).toBeInTheDocument()
    // Sin carga, la marca son las repeticiones.
    expect(within(lista).getByText('20 repeticiones')).toBeInTheDocument()

    await userEvent.click(within(lista).getByRole('link', { name: /Sentadilla/ }))

    const marca = await screen.findByRole('region', { name: 'Tu mejor marca' })
    expect(marca).toHaveTextContent('50 kg × 8')
    expect(marca).toHaveTextContent('Serie 1 del 5 de noviembre de 2026')

    const sesiones = screen.getByRole('list', { name: 'Sesiones' })
    const dias = within(sesiones).getAllByRole('heading', { level: 3 }).map((h) => h.textContent)
    expect(dias).toEqual(['jueves, 5 de noviembre', 'lunes, 2 de noviembre'])
    expect(within(sesiones).getByText('42,5 kg × 12')).toBeInTheDocument()
    // La etiqueta va solo en la serie de la marca.
    expect(within(sesiones).getAllByText('Mejor marca')).toHaveLength(1)
  })

  it('si aún no he entrenado, lo explica y lleva a entrenar', async () => {
    simularProgreso({ '/api/progreso/ejercicios': () => json([]) })
    renderApp('/progreso')

    expect(await screen.findByText(/Aún no has registrado series/)).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ir a entrenar' })).toHaveAttribute('href', '/entrenar')
  })

  it('un ejercicio que aún no hice no tiene marca', async () => {
    simularProgreso({
      '/api/progreso/ejercicios/e1': () => json({ ejercicio: SENTADILLA, mejorMarca: null, sesiones: [] }),
    })
    renderApp('/progreso/ejercicios/e1')

    expect(await screen.findByText(/Aún no has registrado este ejercicio/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Tu mejor marca' })).not.toBeInTheDocument()
  })

  it('si falla la carga, deja intentar de nuevo', async () => {
    let falla = true
    simularProgreso({
      '/api/progreso/ejercicios': () => (falla ? json({ message: 'No tienes permiso para ver esto.' }, 403) : json(LISTA)),
    })
    renderApp('/progreso')

    const aviso = await screen.findByRole('alert')
    falla = false
    await userEvent.click(within(aviso).getByRole('button', { name: 'Intentar de nuevo' }))
    expect(await screen.findByRole('list', { name: 'Ejercicios con histórico' })).toBeInTheDocument()
  })
})

describe('evolución de cargas por ejercicio (GYMM-34)', () => {
  it('grafica la carga máxima por sesión y permite cambiar a volumen total', async () => {
    simularProgreso({ '/api/progreso/ejercicios/e1': () => json(HISTORICO) })
    renderApp('/progreso/ejercicios/e1')

    const evolucion = await screen.findByRole('region', { name: 'Tu evolución' })
    // Por defecto, la carga máxima, de la sesión más antigua a la más reciente.
    expect(within(evolucion).getByRole('radio', { name: /Carga máxima/ })).toBeChecked()
    expect(evolucion).toHaveTextContent(
      'Carga máxima: de 42,5 kg el 2 de noviembre de 2026 a 50 kg el 5 de noviembre de 2026.',
    )
    const filas = () =>
      within(within(evolucion).getByRole('table')).getAllByRole('row').slice(1).map((f) => f.textContent)
    expect(filas()).toEqual(['2 de noviembre de 202642,5 kg', '5 de noviembre de 202650 kg'])

    // Volumen: 42,5 × 12 = 510 el lunes; 50 × 8 + 50 × 6 = 700 el jueves.
    await userEvent.click(within(evolucion).getByRole('radio', { name: /Volumen total/ }))
    expect(evolucion).toHaveTextContent('Volumen total: de 510 kg el 2 de noviembre de 2026 a 700 kg el 5 de noviembre de 2026.')
    expect(filas()).toEqual(['2 de noviembre de 2026510 kg', '5 de noviembre de 2026700 kg'])
  })

  it('con una sola sesión muestra el punto y anuncia que falta otra para la tendencia', async () => {
    simularProgreso({
      '/api/progreso/ejercicios/e1': () => json({ ...HISTORICO, sesiones: HISTORICO.sesiones.slice(0, 1) }),
    })
    renderApp('/progreso/ejercicios/e1')

    const evolucion = await screen.findByRole('region', { name: 'Tu evolución' })
    expect(evolucion).toHaveTextContent('Carga máxima: 50 kg el 5 de noviembre de 2026. Con una sesión más verás la tendencia.')
  })

  it('en un ejercicio sin carga grafica las repeticiones', async () => {
    simularProgreso({
      '/api/progreso/ejercicios/e2': () =>
        json({
          ejercicio: { id: 'e2', nombre: 'Flexiones', grupoMuscular: 'PECHO' },
          mejorMarca: { sesionId: 's2', numeroSerie: 1, cargaKg: 0, repeticiones: 22, fecha: JUEVES },
          sesiones: [
            { sesionId: 's2', fecha: JUEVES, series: [{ numeroSerie: 1, cargaKg: 0, repeticiones: 22 }, { numeroSerie: 2, cargaKg: 0, repeticiones: 18 }] },
            { sesionId: 's1', fecha: LUNES, series: [{ numeroSerie: 1, cargaKg: 0, repeticiones: 20 }] },
          ],
        }),
    })
    renderApp('/progreso/ejercicios/e2')

    const evolucion = await screen.findByRole('region', { name: 'Tu evolución' })
    expect(evolucion).toHaveTextContent('sin peso, así que tu progreso se mide en repeticiones')
    expect(within(evolucion).queryByRole('radio')).not.toBeInTheDocument()
    expect(evolucion).toHaveTextContent('Repeticiones: de 20 rep el 2 de noviembre de 2026 a 40 rep el 5 de noviembre de 2026.')
  })

  it('en un ejercicio con peso también deja ver las repeticiones', async () => {
    simularProgreso({ '/api/progreso/ejercicios/e1': () => json(HISTORICO) })
    renderApp('/progreso/ejercicios/e1')

    const evolucion = await screen.findByRole('region', { name: 'Tu evolución' })
    await userEvent.click(within(evolucion).getByRole('radio', { name: /Repeticiones/ }))
    // 12 el lunes; 8 + 6 el jueves.
    expect(evolucion).toHaveTextContent('Repeticiones: de 12 rep el 2 de noviembre de 2026 a 14 rep el 5 de noviembre de 2026.')
  })

  it('un ejercicio que aún no hice no tiene gráfica', async () => {
    simularProgreso({
      '/api/progreso/ejercicios/e1': () => json({ ejercicio: SENTADILLA, mejorMarca: null, sesiones: [] }),
    })
    renderApp('/progreso/ejercicios/e1')

    expect(await screen.findByText(/Aún no has registrado este ejercicio/)).toBeInTheDocument()
    expect(screen.queryByRole('region', { name: 'Tu evolución' })).not.toBeInTheDocument()
  })

  it('el selector de ejercicio cambia a otro de mis ejercicios', async () => {
    const PRESS = { id: 'e3', nombre: 'Press de banca', grupoMuscular: 'PECHO' as const }
    simularProgreso({
      '/api/progreso/ejercicios': () =>
        json([...LISTA, { ...LISTA[0], ejercicio: PRESS, mejorMarca: { cargaKg: 60, repeticiones: 5, fecha: LUNES } }]),
      '/api/progreso/ejercicios/e1': () => json(HISTORICO),
      '/api/progreso/ejercicios/e3': () =>
        json({
          ejercicio: PRESS,
          mejorMarca: { sesionId: 's1', numeroSerie: 1, cargaKg: 60, repeticiones: 5, fecha: LUNES },
          sesiones: [{ sesionId: 's1', fecha: LUNES, series: [{ numeroSerie: 1, cargaKg: 60, repeticiones: 5 }] }],
        }),
    })
    renderApp('/progreso/ejercicios/e1')

    const selector = await screen.findByRole('combobox', { name: 'Ejercicio' })
    expect(selector).toHaveValue('e1')
    await userEvent.selectOptions(selector, 'Press de banca')

    expect(await screen.findByRole('heading', { level: 1, name: 'Press de banca' })).toBeInTheDocument()
    expect(await screen.findByRole('region', { name: 'Tu evolución' })).toHaveTextContent('Carga máxima: 60 kg')
  })
})

describe('evolución de medidas corporales (GYMM-35)', () => {
  const POSTERIOR = {
    ...EVALUACION_INICIAL,
    id: 'ev2',
    fecha: '2026-10-15T15:00:00.000Z',
    pesoKg: 60,
    porcentajeGrasa: null,
    medidas: [{ tipo: 'PERIMETRO' as const, nombre: 'Cintura', valor: 69.5, unidad: 'cm' }],
  }

  it('grafica el peso por defecto y deja elegir otra medida', async () => {
    simularProgreso({ '/api/progreso/ejercicios': () => json([]) }, { miFicha: [POSTERIOR, EVALUACION_INICIAL] })
    renderApp('/progreso')

    const medidas = await screen.findByRole('region', { name: 'Tus medidas' })
    const selector = await within(medidas).findByRole('combobox', { name: 'Medida' })
    // También los tests de condición física.
    expect(within(selector).getAllByRole('option').map((o) => o.textContent)).toEqual([
      'Peso (kg)',
      'Porcentaje de grasa (%)',
      'Perímetro de cintura (cm)',
      'Flexiones en 1 minuto (rep)',
    ])
    expect(medidas).toHaveTextContent('Peso: de 62,5 kg el 22 de septiembre de 2026 a 60 kg el 15 de octubre de 2026.')

    await userEvent.selectOptions(selector, 'Perímetro de cintura (cm)')
    expect(medidas).toHaveTextContent('Perímetro de cintura: de 72 cm el 22 de septiembre de 2026 a 69,5 cm el 15 de octubre de 2026.')
    const filas = within(within(medidas).getByRole('table')).getAllByRole('row').slice(1)
    expect(filas.map((f) => f.textContent)).toEqual(['22 de septiembre de 202672 cm', '15 de octubre de 202669,5 cm'])

    // La grasa solo se tomó en la primera evaluación.
    await userEvent.selectOptions(selector, 'Porcentaje de grasa (%)')
    expect(medidas).toHaveTextContent('Porcentaje de grasa: 24,5 % el 22 de septiembre de 2026. Con una evaluación más verás la tendencia.')
  })

  it('sin evaluaciones explica cómo empezar', async () => {
    simularProgreso({ '/api/progreso/ejercicios': () => json([]) })
    renderApp('/progreso')

    const medidas = await screen.findByRole('region', { name: 'Tus medidas' })
    expect(await within(medidas).findByText(/Aún no tienes evaluaciones/)).toBeInTheDocument()
    expect(within(medidas).queryByRole('combobox')).not.toBeInTheDocument()
  })

  it('si falla la carga de la ficha, deja intentar de nuevo', async () => {
    let falla = true
    simularProgreso({
      '/api/progreso/ejercicios': () => json([]),
      '/api/perfil/evaluaciones': () => (falla ? json({ message: 'No pudimos cargar tus medidas.' }, 403) : json([EVALUACION_INICIAL])),
    })
    renderApp('/progreso')

    const medidas = await screen.findByRole('region', { name: 'Tus medidas' })
    const aviso = await within(medidas).findByRole('alert')
    falla = false
    await userEvent.click(within(aviso).getByRole('button', { name: 'Intentar de nuevo' }))
    expect(await within(medidas).findByRole('combobox', { name: 'Medida' })).toBeInTheDocument()
  })
})
