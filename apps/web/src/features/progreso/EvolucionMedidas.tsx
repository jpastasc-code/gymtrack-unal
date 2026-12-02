import { useState } from 'react'
import { Link } from 'react-router'
import { Boton } from '../../components/Boton'
import { Selector } from '../../components/Controles'
import { AVISO, VACIO } from '../../components/estilos'
import { GraficaEvolucion } from '../../components/GraficaEvolucion'
import { useMiFicha } from '../evaluacion/api'
import { seriesDeMedidas } from './medidas'

/**
 * Evolución de mis medidas corporales entre evaluaciones (GYMM-35): peso, porcentaje de grasa,
 * perímetros y pliegues, con un selector de la medida. Los datos son los que registró el instructor.
 */
export function EvolucionMedidas() {
  const { data: evaluaciones, isPending, isError, error, refetch } = useMiFicha()
  const [elegida, setElegida] = useState<string | null>(null)

  if (isPending) {
    return (
      <p className="text-grafito" role="status">
        Cargando tus medidas…
      </p>
    )
  }

  if (isError) {
    return (
      <div role="alert" className={AVISO}>
        <p className="font-medium text-alerta">{error.message}</p>
        <Boton variante="texto" className="mt-3 -ml-2" onClick={() => void refetch()}>
          Intentar de nuevo
        </Boton>
      </div>
    )
  }

  const series = seriesDeMedidas(evaluaciones)
  if (series.length === 0) {
    return (
      <div className={VACIO}>
        <p>
          Aún no tienes evaluaciones. Pide a un instructor del gimnasio tu primera evaluación: con ella empieza esta
          gráfica.
        </p>
      </div>
    )
  }

  const serie = series.find((s) => s.clave === elegida) ?? series[0]

  return (
    <>
      <Selector
        etiqueta="Medida"
        value={serie.clave}
        onChange={(e) => setElegida(e.target.value)}
        opciones={series.map((s) => ({ valor: s.clave, nombre: `${s.nombre} (${s.unidad})` }))}
      />
      <GraficaEvolucion datos={serie.puntos} nombre={serie.nombre} unidad={serie.unidad} punto="evaluación" />
      <Link to="/ficha" className="mt-4 inline-flex min-h-11 items-center font-semibold underline underline-offset-4">
        Ver mis evaluaciones completas
      </Link>
    </>
  )
}
