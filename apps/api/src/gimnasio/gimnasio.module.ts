import { Module } from '@nestjs/common';
import { AccesoController } from './acceso.controller';
import { AccesoService } from './acceso.service';
import { GimnasioController } from './gimnasio.controller';
import { GimnasioService } from './gimnasio.service';

@Module({
  controllers: [GimnasioController, AccesoController],
  providers: [GimnasioService, AccesoService],
})
export class GimnasioModule {}
