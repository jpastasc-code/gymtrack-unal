import { ApiProperty } from '@nestjs/swagger';

export const NIVELES_AFORO = ['BAJO', 'MEDIO', 'ALTO'] as const;
export type NivelAforo = (typeof NIVELES_AFORO)[number];

export class AforoGimnasioDto {
  @ApiProperty({ example: 12, description: 'Personas con acceso activo.' })
  presentes: number;

  @ApiProperty({
    type: Number,
    nullable: true,
    example: 30,
    description: 'Cupo de referencia de la franja en curso.',
  })
  capacidad: number | null;

  @ApiProperty({ enum: [...NIVELES_AFORO], nullable: true, example: 'BAJO' })
  nivel: NivelAforo | null;
}
