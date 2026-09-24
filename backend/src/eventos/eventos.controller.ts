import { Controller, Get, Post, Patch, Body, Param, Query, UseGuards } from '@nestjs/common'
import { EventosService } from './eventos.service'
import { CreateEventoDto } from './dto/create-evento.dto'
import { UpdateEventoDto } from './dto/update-evento.dto'
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard'
import { RolesGuard } from '../common/guards/roles.guard'
import { Roles } from '../common/decorators/roles.decorator'
import { CurrentUser } from '../common/decorators/current-user.decorator'
import { Usuario, EventoEstado, Rol } from '../common/domain.types'

const EVENTO_ESTADOS: EventoEstado[] = ['borrador', 'publicado', 'cancelado']

@Controller('eventos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EventosController {
  constructor(private readonly eventosService: EventosService) {}

  @Get()
  async list(
    @CurrentUser() user: Usuario,
    @Query('estado') estado?: string,
  ) {
    const validEstado = estado && EVENTO_ESTADOS.includes(estado as EventoEstado)
      ? (estado as EventoEstado)
      : undefined
    const eventos = await this.eventosService.list(user, validEstado)
    return { eventos }
  }

  @Post()
  @Roles('admin', 'organizer')
  async create(@CurrentUser() user: Usuario, @Body() dto: CreateEventoDto) {
    const evento = await this.eventosService.create(user, dto)
    return { evento }
  }

  @Get(':id')
  async getById(@CurrentUser() user: Usuario, @Param('id') id: string) {
    const evento = await this.eventosService.getById(user, id)
    return { evento }
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: Usuario,
    @Param('id') id: string,
    @Body() dto: UpdateEventoDto,
  ) {
    const evento = await this.eventosService.update(user, id, dto)
    return { evento }
  }

  @Post(':id/publicar')
  async publicar(@CurrentUser() user: Usuario, @Param('id') id: string) {
    const evento = await this.eventosService.publicar(user, id)
    return { evento }
  }

  @Post(':id/cancelar')
  async cancelar(@CurrentUser() user: Usuario, @Param('id') id: string) {
    const evento = await this.eventosService.cancelar(user, id)
    return { evento }
  }
}
