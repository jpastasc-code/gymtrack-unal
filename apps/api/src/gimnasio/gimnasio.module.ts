import { Module } from '@nestjs/common';
import { AccesoController } from './acceso.controller';
import { AccesoService } from './acceso.service';
import { AforoController } from './aforo.controller';
import { AforoService } from './aforo.service';
import { GimnasioController } from './gimnasio.controller';
import { GimnasioService } from './gimnasio.service';

@Module({
  controllers: [GimnasioController, AccesoController, AforoController],
  providers: [GimnasioService, AccesoService, AforoService],
})
export class GimnasioModule {}
