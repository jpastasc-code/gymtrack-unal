import { evolucionPorSesion, type PuntoEvolucion } from '@gymtrack/shared'
import { useState } from 'react'
import { GraficaEvolucion } from '../../components/GraficaEvolucion'
import { GrupoOpciones } from '../../components/GrupoOpciones'
import type { HistoricoEjercicio } from './api'

type Medida = 'carga' | 'volumen' | 'repeticiones'

const MEDIDAS: Record<Medida, { titulo: string; detalle: string; unidad: string; valor: (p: PuntoEvolucion) => number }> = {
  carga: { titulo: 'Carga máxima', detalle: 'La serie más pesada', unidad: 'kg', valor: (p) => p.cargaMaximaKg },
  volumen: { titulo: 'Volumen total', detalle: 'Series × repeticiones × kg', unidad: 'kg', valor: (p) => p.volumenKg },
  repeticiones: { titulo: 'Repeticiones', detalle: 'Todas las de la sesión', unidad: 'rep', valor: (p) => p.repeticiones },
}

/**
 * Gráfica de un ejercicio, sesión por sesión (GYMM-34): carga máxima, volumen total o repeticiones.
 * En un ejercicio que siempre se hizo sin peso solo tiene sentido contar repeticiones.
 */
export function EvolucionEjercicio({ sesiones }: { sesiones: HistoricoEjercicio['sesiones'] }) {
  const puntos = evolucionPorSesion(sesiones)
  const sinCarga = puntos.every((p) => p.cargaMaximaKg === 0)
  const [elegida, setElegida] = useState<Medida>('carga')
  if (puntos.length === 0) return null

  const disponibles: Medida[] = sinCarga ? ['repeticiones'] : ['carga', 'volumen', 'repeticiones']
  const medida = disponibles.includes(elegida) ? elegida : disponibles[0]
  const { titulo: nombreMedida, unidad, valor } = MEDIDAS[medida]
  const datos = puntos.map((p) => ({ fecha: p.fecha, valor: valor(p) }))

  return (
    <section aria-labelledby="titulo-evolucion" className="mt-10">
      <h2 id="titulo-evolucion" className="titular mb-4 text-3xl">
        Tu evolución
      </h2>
      {sinCarga ? (
        <p className="text-grafito">Haces este ejercicio sin peso, así que tu progreso se mide en repeticiones.</p>
      ) : (
        <GrupoOpciones
          leyenda="Qué quieres ver"
          nombre="medida-evolucion"
          forma="lista"
          opciones={disponibles.map((m) => ({ valor: m, titulo: MEDIDAS[m].titulo, detalle: MEDIDAS[m].detalle }))}
          valor={medida}
          onChange={setElegida}
        />
      )}

      <GraficaEvolucion datos={datos} nombre={nombreMedida} unidad={unidad} punto="sesión" />
    </section>
  )
}
