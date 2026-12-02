import { Controller, Get } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AforoGimnasioDto } from './aforo.dto';
import { AforoService } from './aforo.service';

@ApiTags('Gimnasio')
@ApiBearerAuth()
@Controller('gimnasio')
export class AforoController {
  constructor(private readonly aforo: AforoService) {}

  @Get('aforo')
  @ApiOperation({ summary: 'Consultar la ocupación actual del gimnasio' })
  @ApiOkResponse({ type: AforoGimnasioDto })
  @ApiUnauthorizedResponse({ description: 'Se requiere una sesión válida.' })
  @ApiForbiddenResponse({ description: 'Se requiere un perfil activo.' })
  actual(): Promise<AforoGimnasioDto> {
    return this.aforo.actual();
  }
}
