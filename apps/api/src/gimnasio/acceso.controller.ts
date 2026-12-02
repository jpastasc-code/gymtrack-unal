import {
  Controller,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { UsuarioActual } from '../auth/usuario-actual.decorator';
import type { Usuario } from '../generated/prisma/client';
import { AccesoActualDto, RegistroAccesoDto } from './acceso.dto';
import { AccesoService } from './acceso.service';

@ApiTags('Gimnasio')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Inicia sesión para continuar.' })
@Controller('gimnasio')
export class AccesoController {
  constructor(private readonly accesos: AccesoService) {}

  @Get('accesos/actual')
  @ApiOperation({
    summary: 'Mi acceso de hoy, reserva habilitada para entrar y aforo actual',
  })
  @ApiOkResponse({ type: AccesoActualDto })
  @ApiForbiddenResponse({
    description: 'La sesión no pertenece a una cuenta activa.',
  })
  actual(@UsuarioActual() usuario: Usuario): Promise<AccesoActualDto> {
    return this.accesos.actual(usuario.id);
  }

  @Post('reservas/:id/check-in')
  @ApiOperation({
    summary: 'Registrar entrada con una reserva propia en su franja',
  })
  @ApiCreatedResponse({ type: RegistroAccesoDto })
  @ApiBadRequestResponse({ description: 'Identificador inválido.' })
  @ApiNotFoundResponse({ description: 'La reserva no existe.' })
  @ApiForbiddenResponse({
    description:
      'La reserva pertenece a otra persona o la cuenta no está activa.',
  })
  @ApiConflictResponse({
    description:
      'La reserva no está vigente, ya se usó o hay un acceso abierto.',
  })
  entrar(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioActual() usuario: Usuario,
  ) {
    return this.accesos.entrar(id, usuario.id);
  }

  @Post('accesos/:id/check-out')
  @HttpCode(204)
  @ApiOperation({ summary: 'Registrar salida y liberar el cupo' })
  @ApiNoContentResponse({ description: 'Salida registrada.' })
  @ApiBadRequestResponse({ description: 'Identificador inválido.' })
  @ApiNotFoundResponse({ description: 'El acceso no existe.' })
  @ApiForbiddenResponse({
    description:
      'El acceso pertenece a otra persona o la cuenta no está activa.',
  })
  @ApiConflictResponse({ description: 'El acceso ya se cerró.' })
  salir(
    @Param('id', ParseUUIDPipe) id: string,
    @UsuarioActual() usuario: Usuario,
  ) {
    return this.accesos.salir(id, usuario.id);
  }
}
