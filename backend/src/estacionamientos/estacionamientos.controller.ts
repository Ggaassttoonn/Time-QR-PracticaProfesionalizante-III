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
} from '@nestjs/common';
import { EstacionamientosService } from './estacionamientos.service';
import { CreateEstacionamientoDto } from './dto/create-estacionamiento.dto';
import { UpdateEstacionamientoDto } from './dto/update-estacionamiento.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EstacionamientoEstado } from '../common/domain.types';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class EstacionamientosController {
  constructor(
    private readonly estacionamientosService: EstacionamientosService,
  ) {}

  @Get('estacionamientos')
  async list(
    @Query('estado') estado?: EstacionamientoEstado,
    @Query('search') search?: string,
  ) {
    const estacionamientos = await this.estacionamientosService.list(
      estado,
      search,
    );
    return { estacionamientos };
  }

  @Get('estacionamientos/:id')
  async getById(@Param('id') id: string) {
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
    @Param('id') id: string,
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
  async remove(@CurrentUser() user: Usuario, @Param('id') id: string) {
    const result = await this.estacionamientosService.remove(user, id);
    return result;
  }
}
