import {
  fechaEnColombia,
  horaEnColombia,
  timeDeHora,
} from '../cancha/cancha.horario';

export const fechaReserva = (ahora: Date) =>
  new Date(`${fechaEnColombia(ahora)}T00:00:00Z`);

export function franjaEnCurso(ahora: Date) {
  const hora = timeDeHora(horaEnColombia(ahora));
  return { horaInicio: { lte: hora }, horaFin: { gt: hora } };
}

export function reservaEnCurso(ahora: Date) {
  return {
    estado: 'CONFIRMADA',
    fecha: fechaReserva(ahora),
    franja: franjaEnCurso(ahora),
  } as const;
}
