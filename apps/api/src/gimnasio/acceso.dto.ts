import { ApiProperty } from '@nestjs/swagger';

export class RegistroAccesoDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reservaId: string | null;

  @ApiProperty({ type: String, format: 'date-time' })
  entrada: Date;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  salida: Date | null;

  @ApiProperty()
  salidaAutomatica: boolean;
}

export class AccesoActualDto {
  @ApiProperty({ type: RegistroAccesoDto, nullable: true })
  acceso: RegistroAccesoDto | null;

  @ApiProperty({ type: String, format: 'uuid', nullable: true })
  reservaDisponibleId: string | null;

  @ApiProperty({ description: 'Personas dentro del gimnasio en este momento.' })
  aforo: number;
}
