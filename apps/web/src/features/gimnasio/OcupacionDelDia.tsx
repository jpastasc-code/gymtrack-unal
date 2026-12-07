import type { DiaGimnasio, FranjaConCupo } from './api'

/** Igual que el aforo en vivo (DT-19): media desde el 50 % y alta desde el 80 %. */
function nivel(porcentaje: number) {
  if (porcentaje >= 80) return 'alta'
  if (porcentaje >= 50) return 'media'
  return 'baja'
}

const ocupados = (f: FranjaConCupo) => f.cupoMaximo - f.libres
const porcentaje = (f: FranjaConCupo) => Math.round((ocupados(f) / f.cupoMaximo) * 100)
const rango = (f: FranjaConCupo) => `${f.horaInicio}–${f.horaFin}`

/**
 * ¿A qué hora ir? Una barra por franja del día con los cupos ya reservados, para elegir una hora
 * tranquila de un vistazo. Señala la franja más tranquila y la más llena de las que faltan.
 */
export function OcupacionDelDia({ dia }: { dia: DiaGimnasio }) {
  if (dia.franjas.length === 0) return null
  const porVenir = dia.franjas.filter((f) => f.estado !== 'PASADA')
  const candidatas = porVenir.length > 0 ? porVenir : dia.franjas
  const tranquila = candidatas.reduce((a, b) => (porcentaje(b) < porcentaje(a) ? b : a))
  const llena = candidatas.reduce((a, b) => (porcentaje(b) > porcentaje(a) ? b : a))
  const iguales = porcentaje(tranquila) === porcentaje(llena)

  return (
    <figure aria-labelledby="titulo-ocupacion" className="mt-5 rounded-xl bg-hueso p-4">
      <h3 id="titulo-ocupacion" className="font-semibold">
        ¿A qué hora ir?
      </h3>
      <figcaption className="mt-1 text-sm text-grafito">
        {candidatas.length === 1
          ? `Queda una franja: ${rango(tranquila)}, con ${ocupados(tranquila)} de ${tranquila.cupoMaximo} cupos reservados.`
          : iguales
            ? `Todas las franjas tienen ${porcentaje(tranquila)} % de sus cupos reservados.`
          : `Más tranquila: ${rango(tranquila)} (${ocupados(tranquila)} de ${tranquila.cupoMaximo}). Más llena: ${rango(llena)} (${ocupados(llena)} de ${llena.cupoMaximo}).`}
      </figcaption>

      <div aria-hidden="true" className="mt-4 flex h-32 items-end gap-1">
        {dia.franjas.map((f) => {
          const pct = porcentaje(f)
          const pasada = f.estado === 'PASADA'
          const destacada = !iguales && f.id === tranquila.id
          return (
            <div key={f.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
              <div className="relative flex w-full flex-1 items-end overflow-hidden rounded-t-md bg-linea">
                <div
                  className={`w-full rounded-t-md ${pasada ? 'bg-borde-control' : 'bg-negro'}`}
                  style={{ height: `${Math.max(pct, 3)}%` }}
                />
              </div>
              <span
                className={`text-[11px] tabular-nums ${destacada ? 'rounded-full bg-negro px-1 font-bold text-blanco' : pasada ? 'text-borde-control' : 'text-grafito'}`}
              >
                {Number(f.horaInicio.slice(0, 2))}
              </span>
            </div>
          )
        })}
      </div>
      <p aria-hidden="true" className="mt-3 text-xs text-grafito">
        Hora de inicio de cada franja. La resaltada es la más tranquila; en gris, las que ya pasaron.
      </p>

      <table className="sr-only">
        <caption>Cupos reservados por franja</caption>
        <thead>
          <tr>
            <th scope="col">Franja</th>
            <th scope="col">Reservados</th>
            <th scope="col">Ocupación</th>
          </tr>
        </thead>
        <tbody>
          {dia.franjas.map((f) => (
            <tr key={f.id}>
              <td>
                {rango(f)}
                {f.estado === 'PASADA' ? ' (ya pasó)' : ''}
              </td>
              <td>
                {ocupados(f)} de {f.cupoMaximo}
              </td>
              <td>{nivel(porcentaje(f))}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  )
}
