import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AccesoController } from './acceso.controller';
import { AccesoService } from './acceso.service';
import { AforoController } from './aforo.controller';
import { AforoService } from './aforo.service';
import { AforoSocket } from './aforo.socket';
import { GimnasioController } from './gimnasio.controller';
import { GimnasioService } from './gimnasio.service';

@Module({
  imports: [AuthModule],
  controllers: [GimnasioController, AccesoController, AforoController],
  providers: [GimnasioService, AccesoService, AforoService, AforoSocket],
})
export class GimnasioModule {}
