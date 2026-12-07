import { useCallback, useSyncExternalStore } from 'react'
import { useSesion } from './sesion'

/**
 * Cómo ve la app cada persona: la vista **completa** muestra todo (la de siempre) y la **sencilla**
 * deja solo lo esencial y esconde los detalles detrás de un botón. Se elige en el Perfil y se recuerda
 * por usuario en este navegador. Sin preferencia guardada, la vista es completa.
 */
export type Vista = 'sencilla' | 'completa'

const EVENTO = 'gymtrack:vista'
const clave = (usuarioId: string) => `gymtrack:vista:${usuarioId}`

function leer(usuarioId: string | undefined): Vista {
  if (!usuarioId) return 'completa'
  try {
    return localStorage.getItem(clave(usuarioId)) === 'sencilla' ? 'sencilla' : 'completa'
  } catch {
    return 'completa'
  }
}

function suscribir(avisar: () => void) {
  window.addEventListener(EVENTO, avisar)
  window.addEventListener('storage', avisar)
  return () => {
    window.removeEventListener(EVENTO, avisar)
    window.removeEventListener('storage', avisar)
  }
}

export function useVista(): { vista: Vista; sencilla: boolean; cambiarVista: (vista: Vista) => void } {
  const usuarioId = useSesion().perfil?.id
  const vista = useSyncExternalStore(suscribir, () => leer(usuarioId))
  const cambiarVista = useCallback(
    (nueva: Vista) => {
      if (!usuarioId) return
      try {
        localStorage.setItem(clave(usuarioId), nueva)
      } catch {
        // Sin almacenamiento (modo privado): no se puede recordar la preferencia.
      }
      window.dispatchEvent(new Event(EVENTO))
    },
    [usuarioId],
  )
  return { vista, sencilla: vista === 'sencilla', cambiarVista }
}

export const OPCIONES_VISTA: { valor: Vista; titulo: string; detalle: string }[] = [
  {
    valor: 'sencilla',
    titulo: 'Sencilla',
    detalle: 'Lo esencial: tu rutina, entrenar, reservar y tu progreso. Los detalles quedan a un toque.',
  },
  {
    valor: 'completa',
    titulo: 'Completa',
    detalle: 'Todo a la vista: ficha física con cada medida, nutrición paso a paso y catálogo de ejercicios.',
  },
]
