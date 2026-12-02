import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useState } from 'react'
import { apiFetch } from '../../lib/api/client'
import { env, urlAbsoluta } from '../../lib/env'
import { useSesion } from '../auth/sesion'

export interface Aforo {
  presentes: number
  capacidad: number | null
  nivel: 'BAJO' | 'MEDIO' | 'ALTO' | null
}

function leerAforo(texto: unknown): Aforo | null {
  if (typeof texto !== 'string') return null
  try {
    const dato = JSON.parse(texto) as Partial<Aforo> | null
    if (!dato || typeof dato.presentes !== 'number' || !Number.isInteger(dato.presentes) || dato.presentes < 0) return null
    if (dato.capacidad === null && dato.nivel === null) return { presentes: dato.presentes, capacidad: null, nivel: null }
    if (typeof dato.capacidad !== 'number' || !Number.isInteger(dato.capacidad) || dato.capacidad <= 0) return null
    if (dato.nivel !== 'BAJO' && dato.nivel !== 'MEDIO' && dato.nivel !== 'ALTO') return null
    return { presentes: dato.presentes, capacidad: dato.capacidad, nivel: dato.nivel }
  } catch {
    return null
  }
}

const claveAforo = (usuarioId: string | undefined) => ['gimnasio', 'aforo', usuarioId] as const

export function useAforoGimnasio() {
  const { session } = useSesion()
  const token = session?.access_token
  const usuarioId = session?.user.id
  const cliente = useQueryClient()
  const [flujo, setFlujo] = useState<{ token: string; aforo: Aforo } | null>(null)
  const enVivo = flujo !== null && flujo.token === token
  const consulta = useQuery({
    queryKey: claveAforo(usuarioId),
    queryFn: ({ signal }) => apiFetch<Aforo>('/gimnasio/aforo', { signal }),
    enabled: Boolean(token) && !enVivo,
    refetchInterval: 15_000,
    staleTime: 0,
  })

  useEffect(() => {
    if (!token) return
    const url = urlAbsoluta(`${env.apiUrl}/gimnasio/aforo/ws`).replace(/^http/, 'ws')
    let socket: WebSocket | undefined
    let reintento: ReturnType<typeof setTimeout> | undefined
    let espera: ReturnType<typeof setTimeout> | undefined
    let desmontado = false

    function conectar() {
      if (!token) return
      const canal = new WebSocket(url)
      socket = canal
      const esperarLectura = () => {
        clearTimeout(espera)
        espera = setTimeout(() => canal.close(), 15_000)
      }
      esperarLectura()
      canal.addEventListener('open', () => {
        if (!desmontado) canal.send(token)
      })
      canal.addEventListener('message', (evento) => {
        if (desmontado) return
        const aforo = leerAforo(evento.data)
        if (!aforo) return
        esperarLectura()
        cliente.setQueryData(claveAforo(usuarioId), aforo)
        setFlujo({ token, aforo })
      })
      canal.addEventListener('close', (evento) => {
        clearTimeout(espera)
        if (desmontado) return
        setFlujo(null)
        if (evento.code !== 1008) reintento = setTimeout(conectar, 3_000)
      })
    }
    conectar()
    return () => {
      desmontado = true
      clearTimeout(reintento)
      clearTimeout(espera)
      socket?.close()
    }
  }, [token, usuarioId, cliente])

  return { ...consulta, data: enVivo ? flujo.aforo : consulta.data, enVivo }
}
