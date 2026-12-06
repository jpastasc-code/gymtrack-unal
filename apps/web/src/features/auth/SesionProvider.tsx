import { useQuery, useQueryClient } from '@tanstack/react-query'
import type { Session } from '@supabase/supabase-js'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { ApiError, apiFetch, configurarProveedorToken } from '../../lib/api/client'
import { supabase } from '../../lib/supabase'
import { mensajeErrorLogin } from './mensajes'
import { ContextoSesion, type EstadoSesion, type ValorSesion } from './sesion'
import type { PerfilSesion } from './tipos'

/**
 * Mantiene la sesión de Supabase Auth, entrega el token al cliente HTTP y carga
 * el perfil de GymTrack (con su rol) desde el API.
 */
export function SesionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<Session | null>(null)
  const [estado, setEstado] = useState<EstadoSesion>(supabase ? 'cargando' : 'sin-sesion')
  /** Cuenta cuyos datos hay en caché: `undefined` mientras no se sabe, `null` sin sesión. */
  const idActual = useRef<string | null | undefined>(undefined)

  useEffect(() => {
    if (!supabase) return
    const cliente = supabase
    configurarProveedorToken(async () => {
      const { data } = await cliente.auth.getSession()
      return data.session?.access_token ?? null
    })

    let activo = true
    void cliente.auth.getSession().then(({ data }) => {
      if (!activo) return
      idActual.current ??= data.session?.user.id ?? null
      setSession(data.session)
      setEstado(data.session ? 'con-sesion' : 'sin-sesion')
    })
    const { data } = cliente.auth.onAuthStateChange((_evento, nueva) => {
      // Al salir o al entrar con otra cuenta, los datos en caché son de la persona anterior.
      const idNuevo = nueva?.user.id ?? null
      if (idActual.current !== undefined && idActual.current !== idNuevo) queryClient.removeQueries()
      idActual.current = idNuevo
      setSession(nueva)
      setEstado(nueva ? 'con-sesion' : 'sin-sesion')
    })
    return () => {
      activo = false
      data.subscription.unsubscribe()
      configurarProveedorToken(() => null)
    }
  }, [queryClient])

  const idUsuario = session?.user.id
  const consultaPerfil = useQuery({
    queryKey: ['auth', 'yo', idUsuario],
    queryFn: ({ signal }) => apiFetch<PerfilSesion>('/auth/yo', { signal }),
    enabled: !!idUsuario,
    staleTime: 5 * 60_000,
  })

  const cerrarSesion = useCallback(async () => {
    await supabase?.auth.signOut()
    // Nada de la cuenta que sale debe verse en la siguiente (perfil, rutina, reservas…).
    queryClient.removeQueries()
  }, [queryClient])

  // Si el API dice que el token ya no sirve, la sesión local tampoco.
  const errorPerfil = consultaPerfil.error instanceof ApiError ? consultaPerfil.error : null
  const refetchPerfil = consultaPerfil.refetch
  useEffect(() => {
    if (errorPerfil?.status === 401) void cerrarSesion()
  }, [errorPerfil, cerrarSesion])

  const iniciarSesion = useCallback(async (correo: string, contrasena: string) => {
    if (!supabase) {
      return 'La app no está configurada para iniciar sesión (faltan las variables de Supabase).'
    }
    const { error } = await supabase.auth.signInWithPassword({
      email: correo.trim().toLowerCase(),
      password: contrasena,
    })
    return error ? mensajeErrorLogin(error) : null
  }, [])

  const valor = useMemo<ValorSesion>(
    () => ({
      estado,
      session,
      perfil: consultaPerfil.data ?? null,
      cargandoPerfil: consultaPerfil.isPending && !!idUsuario,
      errorPerfil,
      reintentarPerfil: () => void refetchPerfil(),
      iniciarSesion,
      cerrarSesion,
    }),
    [estado, session, consultaPerfil.data, consultaPerfil.isPending, idUsuario, errorPerfil, refetchPerfil, iniciarSesion, cerrarSesion],
  )

  return <ContextoSesion.Provider value={valor}>{children}</ContextoSesion.Provider>
}
