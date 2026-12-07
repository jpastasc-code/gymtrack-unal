import type { PuntoGrafica } from '../../components/GraficaEvolucion'
import type { Evaluacion } from '../evaluacion/api'
import { PERIMETROS, PLIEGUES, TESTS_FISICOS } from '../evaluacion/rangos'

/** Una medida corporal con su valor en cada evaluación donde se tomó (GYMM-35). */
export interface SerieMedida {
  /** Única por medida: tipo, nombre y unidad. */
  clave: string
  /** Para el selector y la gráfica: "Peso", "Perímetro de cintura". */
  nombre: string
  unidad: string
  /** De la evaluación más antigua a la más reciente. */
  puntos: PuntoGrafica[]
}

const ORDEN_PERIMETROS = PERIMETROS.map((m) => m.nombre)
const ORDEN_PLIEGUES = PLIEGUES.map((m) => m.nombre)
const ORDEN_TESTS = TESTS_FISICOS.map((m) => m.nombre)
const posicion = (orden: string[], nombre: string) => {
  const i = orden.indexOf(nombre)
  return i === -1 ? orden.length : i
}

/**
 * Lo que el instructor registra en las evaluaciones, para ver su evolución: peso, porcentaje de
 * grasa, perímetros y pliegues (GYMM-35) y los tests de condición física (flexiones, salto…).
 * Una medida aparece solo si se tomó en al menos una evaluación (el porcentaje de grasa es opcional).
 * Orden: peso, grasa, perímetros, pliegues y tests, en el orden del formulario del instructor.
 */
export function seriesDeMedidas(evaluaciones: readonly Evaluacion[]): SerieMedida[] {
  const cronologicas = [...evaluaciones].sort((a, b) => a.fecha.localeCompare(b.fecha))

  const peso: SerieMedida = {
    clave: 'peso',
    nombre: 'Peso',
    unidad: 'kg',
    puntos: cronologicas.map((e) => ({ fecha: e.fecha, valor: e.pesoKg })),
  }
  const grasa: SerieMedida = {
    clave: 'grasa',
    nombre: 'Porcentaje de grasa',
    unidad: '%',
    puntos: cronologicas.flatMap((e) => (e.porcentajeGrasa === null ? [] : [{ fecha: e.fecha, valor: e.porcentajeGrasa }])),
  }

  const otras = new Map<string, SerieMedida>()
  const orden = new Map<string, [number, number]>()
  for (const e of cronologicas) {
    for (const m of e.medidas) {
      const tipo = m.tipo === 'PERIMETRO' ? 0 : m.tipo === 'PLIEGUE' ? 1 : 2
      const clave = `${m.tipo}:${m.nombre}:${m.unidad}`
      if (!otras.has(clave)) {
        otras.set(clave, {
          clave,
          nombre: tipo === 2 ? m.nombre : `${tipo === 0 ? 'Perímetro' : 'Pliegue'} de ${m.nombre.toLowerCase()}`,
          unidad: m.unidad,
          puntos: [],
        })
        orden.set(clave, [tipo, posicion([ORDEN_PERIMETROS, ORDEN_PLIEGUES, ORDEN_TESTS][tipo], m.nombre)])
      }
      otras.get(clave)!.puntos.push({ fecha: e.fecha, valor: m.valor })
    }
  }

  const ordenadas = [...otras.values()].sort((a, b) => {
    const [ta, pa] = orden.get(a.clave)!
    const [tb, pb] = orden.get(b.clave)!
    return ta - tb || pa - pb || a.nombre.localeCompare(b.nombre, 'es')
  })

  return [peso, grasa, ...ordenadas].filter((s) => s.puntos.length > 0)
}
