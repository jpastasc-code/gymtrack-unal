import { screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { EVALUACION_INICIAL, PERFIL_DEPORTISTA, renderApp, simularApi } from '../../test/renderApp'
import { crearSupabaseFalso } from '../../test/supabaseFalso'

const supabaseFalso = vi.hoisted(() => ({ actual: null as ReturnType<typeof crearSupabaseFalso> | null }))
vi.mock('../../lib/supabase', async () => {
  const { crearSupabaseFalso } = await import('../../test/supabaseFalso')
  supabaseFalso.actual = crearSupabaseFalso()
  return { supabase: supabaseFalso.actual }
})

const CLAVE = `gymtrack:vista:${PERFIL_DEPORTISTA.id}`

beforeEach(() => {
  localStorage.clear()
  supabaseFalso.actual!.reiniciar()
  supabaseFalso.actual!.conSesion()
})

describe('vista sencilla o completa', () => {
  it('se elige en el perfil y se recuerda para ese usuario', async () => {
    simularApi()
    renderApp('/perfil')

    const seccion = await screen.findByRole('region', { name: 'Cómo ves la app' })
    // Sin preferencia guardada, la app se ve completa.
    expect(within(seccion).getByRole('radio', { name: /Completa/ })).toBeChecked()

    await userEvent.click(within(seccion).getByRole('radio', { name: /Sencilla/ }))
    expect(within(seccion).getByRole('radio', { name: /Sencilla/ })).toBeChecked()
    expect(within(seccion).getByRole('status')).toHaveTextContent('ahora ves la app en vista sencilla')
    expect(localStorage.getItem(CLAVE)).toBe('sencilla')
  })

  it('en la vista sencilla, Inicio muestra solo lo esencial', async () => {
    localStorage.setItem(CLAVE, 'sencilla')
    simularApi()
    renderApp('/')

    const secciones = await screen.findByRole('navigation', { name: 'Más secciones' })
    expect(within(secciones).getByRole('link', { name: /Progreso/ })).toBeInTheDocument()
    expect(within(secciones).queryByRole('link', { name: /Ficha física/ })).not.toBeInTheDocument()
    expect(within(secciones).queryByRole('link', { name: /Nutrición/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Ver todas las secciones' })).toHaveAttribute('href', '/perfil')
  })

  it('en la vista completa, Inicio muestra todas las secciones', async () => {
    simularApi()
    renderApp('/')

    const secciones = await screen.findByRole('navigation', { name: 'Más secciones' })
    for (const nombre of [/Ficha física/, /Nutrición/, /Progreso/, /Catálogo de ejercicios/]) {
      expect(within(secciones).getByRole('link', { name: nombre })).toBeInTheDocument()
    }
  })

  it('en la vista sencilla, la ficha muestra la última evaluación resumida y lo demás a un toque', async () => {
    localStorage.setItem(CLAVE, 'sencilla')
    const posterior = { ...EVALUACION_INICIAL, id: 'ev2', fecha: '2026-10-15T15:00:00.000Z', pesoKg: 60 }
    simularApi({ miFicha: [posterior, EVALUACION_INICIAL] })
    renderApp('/ficha')

    const lista = await screen.findByRole('list', { name: 'Mis evaluaciones' })
    expect(within(lista).getAllByRole('heading', { level: 2 }).map((h) => h.textContent)).toEqual([
      'Evaluación, 15 de octubre de 2026',
    ])
    expect(within(lista).getByText('60 kg')).toBeInTheDocument()
    expect(within(lista).queryByText('Cintura')).not.toBeInTheDocument()

    await userEvent.click(within(lista).getByRole('button', { name: 'Ver todas las medidas' }))
    expect(within(lista).getByText('Cintura')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Ver evaluaciones anteriores (1)' }))
    const anteriores = screen.getByRole('list', { name: 'Evaluaciones anteriores' })
    expect(within(anteriores).getByRole('heading', { level: 2 })).toHaveTextContent('Evaluación inicial, 22 de septiembre de 2026')
  })
})
