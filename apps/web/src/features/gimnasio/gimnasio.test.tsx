import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { PERFIL_DEPORTES, renderApp, simularApi } from '../../test/renderApp'
import { GIMNASIO_BASE } from '../../test/gimnasioFalso'
import { crearSupabaseFalso } from '../../test/supabaseFalso'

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

const franjas = () => within(screen.getByRole('list', { name: 'Franjas del día' }))

describe('reserva de cupo en el gimnasio (GYMM-27)', () => {
  it('llega desde Reservas y muestra los cupos de hoy, sin las franjas que ya pasaron', async () => {
    simularApi()
    const router = renderApp('/reservas')
    await userEvent.click(await screen.findByRole('link', { name: /Gimnasio/ }))
    expect(router.state.location.pathname).toBe('/reservas/gimnasio')

    expect(await screen.findByText('12 cupos libres de 30')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Hoy', pressed: true })).toBeInTheDocument()
    expect(franjas().queryByText('06:00–07:00')).not.toBeInTheDocument()
    expect(screen.getByText('Aún no tienes cupos reservados.')).toBeInTheDocument()
    // Solo el personal de deportes configura los cupos.
    expect(screen.queryByRole('link', { name: 'Configurar cupos' })).not.toBeInTheDocument()
  })

  it('reserva el último cupo de una franja y lo cancela desde Mis reservas', async () => {
    simularApi()
    renderApp('/reservas/gimnasio')

    await userEvent.click(await screen.findByRole('button', { name: 'Mañana' }))
    expect(franjas().getByText('Sin cupos')).toBeInTheDocument()
    await userEvent.click(
      franjas().getByRole('button', { name: 'Reservar cupo el miércoles 11 de noviembre de 08:00 a 09:00' }),
    )

    expect(await screen.findByText('Listo, tienes cupo el miércoles 11 de noviembre de 08:00 a 09:00.')).toBeInTheDocument()
    expect(await franjas().findByText('Tu cupo')).toBeInTheDocument()
    const mias = await screen.findByRole('list', { name: 'Tus cupos reservados' })
    expect(mias).toHaveTextContent('Miércoles 11 de noviembre08:00–09:00')

    await userEvent.click(within(mias).getByRole('button', { name: /Cancelar tu cupo/ }))
    await userEvent.click(screen.getByRole('button', { name: 'Sí, cancelar' }))
    expect(
      await screen.findByText('Reserva cancelada: liberaste tu cupo del miércoles 11 de noviembre de 08:00 a 09:00.'),
    ).toBeInTheDocument()
    expect(await screen.findByText('Aún no tienes cupos reservados.')).toBeInTheDocument()
    expect(await franjas().findByText('1 cupo libre de 20')).toBeInTheDocument()
    // El aviso de la reserva ya cancelada desaparece.
    expect(screen.queryByText(/Listo, tienes cupo/)).not.toBeInTheDocument()
  })

  it('si la franja se llenó mientras tanto, lo explica', async () => {
    const lleno = structuredClone(GIMNASIO_BASE)
    // La pantalla la ve con un cupo, pero el servidor ya no tiene ninguno.
    lleno.dias[0].franjas[1].libres = 0
    lleno.dias[0].franjas[1].estado = 'DISPONIBLE'
    simularApi({ gimnasio: lleno })
    renderApp('/reservas/gimnasio')

    await userEvent.click(await screen.findByRole('button', { name: /Reservar cupo el martes 10 de noviembre/ }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Esa franja se llenó. Elige otra hora.')
  })

  it('el personal de deportes cambia el cupo de una franja', async () => {
    const fetchMock = simularApi({ perfil: PERFIL_DEPORTES })
    renderApp('/panel')

    const secciones = await screen.findByRole('navigation', { name: 'Secciones del panel' })
    await userEvent.click(within(secciones).getByRole('link', { name: /Cupos/ }))
    expect(await screen.findByRole('heading', { level: 1, name: 'Cupos del gimnasio' })).toBeInTheDocument()
    expect(screen.getByText('30 personas')).toBeInTheDocument()

    await userEvent.click(screen.getByRole('button', { name: 'Cambiar el cupo de 18:00 a 19:00' }))
    await userEvent.click(screen.getByRole('button', { name: 'Subir cupo de 18:00 a 19:00' }))
    await userEvent.click(screen.getByRole('button', { name: 'Guardar cupo' }))

    expect(await screen.findByText('Cupo del martes de 18:00 a 19:00: 35 personas.')).toBeInTheDocument()
    expect(await screen.findByText('35 personas')).toBeInTheDocument()
    const patch = fetchMock.mock.calls.find(([, init]) => init?.method === 'PATCH')!
    expect(JSON.parse(String(patch[1]!.body))).toEqual({ cupoMaximo: 35 })
  })

  it('si no cargan los cupos, explica el problema y deja reintentar', async () => {
    simularApi({ gimnasio: { ...GIMNASIO_BASE, error: 403 } })
    renderApp('/reservas/gimnasio')
    const alerta = await screen.findByRole('alert')
    expect(alerta).toHaveTextContent('El servidor tuvo un problema. Intenta de nuevo.')
    expect(within(alerta).getByRole('button', { name: 'Intentar de nuevo' })).toBeInTheDocument()
  })
})

describe('¿a qué hora ir? ocupación por franja', () => {
  it('muestra la ocupación de cada franja del día y señala la más tranquila', async () => {
    simularApi()
    renderApp('/reservas/gimnasio')

    const grafica = await screen.findByRole('figure', { name: '¿A qué hora ir?' })
    // Hoy solo queda la franja de las 18:00 (la de las 6:00 ya pasó).
    expect(grafica).toHaveTextContent('Queda una franja: 18:00–19:00, con 18 de 30 cupos reservados.')
    const filas = within(within(grafica).getByRole('table')).getAllByRole('row').slice(1)
    expect(filas.map((f) => f.textContent)).toEqual(['06:00–07:00 (ya pasó)0 de 30baja', '18:00–19:0018 de 30media'])

    await userEvent.click(screen.getByRole('button', { name: 'Mañana' }))
    expect(screen.getByRole('figure', { name: '¿A qué hora ir?' })).toHaveTextContent(
      'Más tranquila: 08:00–09:00 (19 de 20). Más llena: 07:00–08:00 (20 de 20).',
    )
  })
})

describe('acceso al gimnasio (GYMM-32)', () => {
  it('registra entrada y salida, actualiza el aforo y muestra el cupo liberado', async () => {
    const gimnasio = structuredClone(GIMNASIO_BASE)
    gimnasio.acceso = { aforo: 0, acceso: null, reservaDisponibleId: 'rg1' }
    gimnasio.mias = [{ id: 'rg1', fecha: '2026-11-10', diaSemana: 2, horaInicio: '18:00', horaFin: '19:00' }]
    Object.assign(gimnasio.dias[0].franjas[1], { estado: 'TUYA', reservaId: 'rg1' })
    simularApi({ gimnasio })
    renderApp('/reservas/gimnasio')

    await userEvent.click(await screen.findByRole('button', { name: 'Registrar entrada' }))
    expect(await screen.findByText('Estás dentro del gimnasio')).toBeInTheDocument()
    expect(await screen.findByText('1 persona dentro')).toBeInTheDocument()
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar salida' }))
    expect(await screen.findByText('Liberaste tu cupo.')).toBeInTheDocument()
    expect(await screen.findByText('0 personas dentro')).toBeInTheDocument()
    expect(await franjas().findByText('Cupo liberado')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar entrada' })).not.toBeInTheDocument()
  })

  it('muestra el conflicto del servidor y permite volver a intentar la entrada', async () => {
    simularApi({
      gimnasio: {
        ...GIMNASIO_BASE,
        acceso: { aforo: 0, acceso: null, reservaDisponibleId: 'rg1' },
        errorEntrada: 'Necesitas una reserva confirmada en la franja actual.',
      },
    })
    renderApp('/reservas/gimnasio')
    await userEvent.click(await screen.findByRole('button', { name: 'Registrar entrada' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Necesitas una reserva confirmada en la franja actual.')
    expect(screen.getByRole('button', { name: 'Registrar entrada' })).toBeEnabled()
  })

  it('muestra el cierre automático sin ofrecer otra salida', async () => {
    simularApi({
      gimnasio: {
        ...GIMNASIO_BASE,
        acceso: {
          aforo: 0,
          reservaDisponibleId: null,
          acceso: { id: 'ac1', reservaId: 'rg1', entrada: '2026-11-10T23:00:00Z', salida: '2026-11-11T00:00:00Z', salidaAutomatica: true },
        },
      },
    })
    renderApp('/reservas/gimnasio')
    expect(await screen.findByText('Salida registrada automáticamente')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Registrar salida' })).not.toBeInTheDocument()
  })
})

describe('aforo del gimnasio en vivo (GYMM-33)', () => {
  class CanalFalso extends EventTarget {
    static ultimo: CanalFalso
    enviar = vi.fn()
    send = this.enviar
    close = vi.fn()

    constructor() {
      super()
      CanalFalso.ultimo = this
    }
  }

  beforeEach(() => vi.stubGlobal('WebSocket', CanalFalso))
  afterEach(() => vi.unstubAllGlobals())

  it('muestra el aforo en Inicio y cambia el nivel al recibir una actualización', async () => {
    simularApi({ gimnasio: { ...GIMNASIO_BASE, aforo: { presentes: 2, capacidad: 10, nivel: 'BAJO' } } })
    const router = renderApp('/')
    const panel = within(await screen.findByRole('region', { name: 'Aforo del gimnasio' }))
    expect(await panel.findByText('Ocupación baja')).toBeInTheDocument()
    expect(panel.getByText('2 personas dentro')).toBeInTheDocument()
    await waitFor(() => expect(CanalFalso.ultimo).toBeDefined())
    const canal = CanalFalso.ultimo
    act(() => canal.dispatchEvent(new Event('open')))
    expect(canal.enviar).toHaveBeenCalledWith(expect.any(String))
    await act(async () => {
      canal.dispatchEvent(new MessageEvent('message', { data: JSON.stringify({ presentes: 8, capacidad: 10, nivel: 'ALTO' }) }))
    })
    expect(await panel.findByText('Ocupación alta')).toBeInTheDocument()
    expect(panel.getByText('8 personas dentro')).toBeInTheDocument()
    expect(panel.getByText('En vivo')).toBeInTheDocument()
    expect(router.state.location.pathname).toBe('/')

    act(() => canal.dispatchEvent(new CloseEvent('close', { code: 1006 })))
    expect(await panel.findByText('Actualización periódica')).toBeInTheDocument()
    await userEvent.click(screen.getByRole('link', { name: 'Reservas' }))
    expect(canal.close).toHaveBeenCalled()
  })

  it('muestra fuera de horario en la pantalla de gimnasio', async () => {
    simularApi({ gimnasio: { ...GIMNASIO_BASE, aforo: { presentes: 0, capacidad: null, nivel: null } } })
    renderApp('/reservas/gimnasio')
    expect(await screen.findByText('Sin franja activa en este momento.')).toBeInTheDocument()
  })
})
