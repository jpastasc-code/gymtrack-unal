import { describe, expect, it } from 'vitest'
import type { Evaluacion } from '../evaluacion/api'
import { seriesDeMedidas } from './medidas'

const evaluacion = (fecha: string, cambios: Partial<Evaluacion> = {}): Evaluacion => ({
  id: fecha,
  fecha,
  pesoKg: 70,
  tallaCm: 170,
  porcentajeGrasa: 20,
  imc: 24.2,
  nivelActividad: null,
  observaciones: null,
  instructor: { id: 'i1', nombres: 'Iván', apellidos: 'Prueba' },
  medidas: [],
  ...cambios,
})

describe('seriesDeMedidas (GYMM-35)', () => {
  it('ordena cada medida de la evaluación más antigua a la más reciente', () => {
    const series = seriesDeMedidas([
      evaluacion('2026-11-10T15:00:00.000Z', { pesoKg: 66 }),
      evaluacion('2026-09-22T15:00:00.000Z', { pesoKg: 70 }),
      evaluacion('2026-10-15T15:00:00.000Z', { pesoKg: 68.5 }),
    ])
    expect(series[0]).toMatchObject({ clave: 'peso', nombre: 'Peso', unidad: 'kg' })
    expect(series[0].puntos.map((p) => p.valor)).toEqual([70, 68.5, 66])
  })

  it('omite las evaluaciones sin porcentaje de grasa y la medida si nunca se tomó', () => {
    const conAlguna = seriesDeMedidas([
      evaluacion('2026-09-22', { porcentajeGrasa: 24 }),
      evaluacion('2026-10-15', { porcentajeGrasa: null }),
    ])
    expect(conAlguna.find((s) => s.clave === 'grasa')?.puntos).toEqual([{ fecha: '2026-09-22', valor: 24 }])

    const sinNinguna = seriesDeMedidas([evaluacion('2026-09-22', { porcentajeGrasa: null })])
    expect(sinNinguna.map((s) => s.clave)).toEqual(['peso'])
  })

  it('incluye perímetros, pliegues y tests físicos en el orden del formulario', () => {
    const series = seriesDeMedidas([
      evaluacion('2026-09-22', {
        medidas: [
          { tipo: 'PLIEGUE', nombre: 'Tríceps', valor: 12, unidad: 'mm' },
          { tipo: 'PERIMETRO', nombre: 'Cadera', valor: 95, unidad: 'cm' },
          { tipo: 'TEST_FISICO', nombre: 'Flexiones en 1 minuto', valor: 20, unidad: 'rep' },
          { tipo: 'PERIMETRO', nombre: 'Cintura', valor: 80, unidad: 'cm' },
        ],
      }),
    ])
    expect(series.map((s) => s.nombre)).toEqual([
      'Peso',
      'Porcentaje de grasa',
      'Perímetro de cintura',
      'Perímetro de cadera',
      'Pliegue de tríceps',
      'Flexiones en 1 minuto',
    ])
    expect(series.find((s) => s.nombre === 'Pliegue de tríceps')?.unidad).toBe('mm')
  })

  it('una medida tomada solo en algunas evaluaciones tiene solo esos puntos', () => {
    const cintura = { tipo: 'PERIMETRO' as const, nombre: 'Cintura', unidad: 'cm' }
    const series = seriesDeMedidas([
      evaluacion('2026-09-22', { medidas: [{ ...cintura, valor: 80 }] }),
      evaluacion('2026-10-15'),
      evaluacion('2026-11-10', { medidas: [{ ...cintura, valor: 77.5 }] }),
    ])
    expect(series.find((s) => s.nombre === 'Perímetro de cintura')?.puntos).toEqual([
      { fecha: '2026-09-22', valor: 80 },
      { fecha: '2026-11-10', valor: 77.5 },
    ])
  })

  it('sin evaluaciones no hay series', () => {
    expect(seriesDeMedidas([])).toEqual([])
  })
})
