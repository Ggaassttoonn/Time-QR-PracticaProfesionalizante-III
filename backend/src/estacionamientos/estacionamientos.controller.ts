import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { EstacionamientosService } from './estacionamientos.service';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';

const ESTADOS: EstacionamientoEstado[] = ['disponible', 'lleno', 'cerrado'];

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class EstacionamientosController {
  constructor(
    private readonly estacionamientosService: EstacionamientosService,
  ) {}

  @Get('estacionamientos')
  async list(
    @Query('estado') estado?: string,
    @Query('search') search?: string,
  ) {
    // El cast de tipos no valida nada: sin lista blanca, un valor basura
    // llega al enum de Postgres y revienta con 500.
    if (estado && !ESTADOS.includes(estado as EstacionamientoEstado)) {
      throw new BadRequestException('Estado invalido');
    }
    const estacionamientos = await this.estacionamientosService.list(
      estado as EstacionamientoEstado | undefined,
      search,
    );
    return { estacionamientos };
  }

  @Get('estacionamientos/:id')
  async getById(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    const estacionamiento = await this.estacionamientosService.getById(id);
    return { estacionamiento };
  }

  @Post('estacionamientos')
  @Roles('admin', 'organizer')
  async create(
    @CurrentUser() user: Usuario,
    @Body() dto: CreateEstacionamientoDto,
  ) {
    const estacionamiento = await this.estacionamientosService.create(
      user,
      dto,
    );
    return { estacionamiento };
  }

  @Patch('estacionamientos/:id')
  @Roles('admin', 'organizer')
  async update(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateEstacionamientoDto,
  ) {
    const estacionamiento = await this.estacionamientosService.update(
      user,
      id,
      dto,
    );
    return { estacionamiento };
  }

  @Delete('estacionamientos/:id')
  @Roles('admin', 'organizer')
  async remove(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const result = await this.estacionamientosService.remove(user, id);
    return result;
  }
}
