import { evolucionPorSesion, type PuntoEvolucion } from '@gymtrack/shared'
import { useState } from 'react'
import { VACIO } from '../../components/estilos'
import { GraficaEvolucion } from '../../components/GraficaEvolucion'
import { GrupoOpciones } from '../../components/GrupoOpciones'
import type { HistoricoEjercicio } from './api'

type Medida = 'carga' | 'volumen'

const MEDIDAS: Record<Medida, { titulo: string; detalle: string; valor: (p: PuntoEvolucion) => number }> = {
  carga: { titulo: 'Carga máxima', detalle: 'La serie más pesada', valor: (p) => p.cargaMaximaKg },
  volumen: { titulo: 'Volumen total', detalle: 'Series × repeticiones × kg', valor: (p) => p.volumenKg },
}

/** Gráfica de la carga máxima o del volumen de un ejercicio, sesión por sesión (GYMM-34). */
export function EvolucionEjercicio({ sesiones }: { sesiones: HistoricoEjercicio['sesiones'] }) {
  const [medida, setMedida] = useState<Medida>('carga')
  const puntos = evolucionPorSesion(sesiones)
  if (puntos.length === 0) return null

  const titulo = (
    <h2 id="titulo-evolucion" className="titular mb-4 text-3xl">
      Tu evolución
    </h2>
  )

  if (puntos.every((p) => p.cargaMaximaKg === 0)) {
    return (
      <section aria-labelledby="titulo-evolucion" className="mt-10">
        {titulo}
        <p className={VACIO}>
          Haces este ejercicio sin carga, así que no hay kilos que graficar. Tu progreso está en las repeticiones de cada
          serie, aquí abajo.
        </p>
      </section>
    )
  }

  const { titulo: nombreMedida, valor } = MEDIDAS[medida]
  const datos = puntos.map((p) => ({ fecha: p.fecha, valor: valor(p) }))

  return (
    <section aria-labelledby="titulo-evolucion" className="mt-10">
      {titulo}
      <GrupoOpciones
        leyenda="Qué quieres ver"
        nombre="medida-evolucion"
        forma="fila"
        opciones={(Object.keys(MEDIDAS) as Medida[]).map((m) => ({
          valor: m,
          titulo: MEDIDAS[m].titulo,
          detalle: MEDIDAS[m].detalle,
        }))}
        valor={medida}
        onChange={setMedida}
      />

      <GraficaEvolucion datos={datos} nombre={nombreMedida} unidad="kg" punto="sesión" />
    </section>
  )
}
