import { Injectable } from '@nestjs/common';
import { diaSemanaIso, fechaEnColombia } from '../cancha/cancha.horario';
import { PrismaService } from '../prisma/prisma.service';
import type { AforoGimnasioDto, NivelAforo } from './aforo.dto';
import { reservaEnCurso } from './gimnasio.horario';

export function nivelDeAforo(
  presentes: number,
  capacidad: number | null,
): NivelAforo | null {
  if (!capacidad) return null;
  if (presentes >= capacidad * 0.8) return 'ALTO';
  return presentes >= capacidad * 0.5 ? 'MEDIO' : 'BAJO';
}

@Injectable()
export class AforoService {
  constructor(private readonly prisma: PrismaService) {}

  async actual(ahora = new Date()): Promise<AforoGimnasioDto> {
    const vigente = reservaEnCurso(ahora);
    const [presentes, franja] = await this.prisma.$transaction(
      [
        this.prisma.registroAcceso.count({
          where: { salida: null, reserva: vigente },
        }),
        this.prisma.franjaGimnasio.findFirst({
          where: {
            ...vigente.franja,
            diaSemana: diaSemanaIso(fechaEnColombia(ahora)),
            OR: [
              { activa: true },
              {
                reservas: {
                  some: {
                    estado: vigente.estado,
                    fecha: vigente.fecha,
                    accesos: { none: { salida: { not: null } } },
                  },
                },
              },
            ],
          },
          orderBy: { cupoMaximo: 'desc' },
          select: { cupoMaximo: true },
        }),
      ],
      { isolationLevel: 'RepeatableRead' },
    );
    const capacidad = franja?.cupoMaximo ?? null;
    return { presentes, capacidad, nivel: nivelDeAforo(presentes, capacidad) };
  }
}
