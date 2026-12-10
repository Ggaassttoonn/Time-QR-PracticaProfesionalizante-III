// =============================================================================
// ARCHIVO: backend/src/users/users.controller.ts
// FUNCION: Controlador de administracion de usuarios (/api/usuarios).
// Permite listar cuentas y cambiar roles (protegido para administradores).
// =============================================================================
import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  BadRequestException,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateRolDto } from './dto/update-rol.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Rol, Usuario } from '../common/domain.types';

const ROLES_VALIDOS: Rol[] = ['admin', 'organizer', 'staff', 'participant'];

@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async list(@Query('rol') rol?: string) {
    if (rol !== undefined && !(ROLES_VALIDOS as string[]).includes(rol)) {
      throw new BadRequestException('Rol invalido');
    }
    const usuarios = await this.usersService.list(rol as Rol | undefined);
    return { usuarios };
  }

  @Patch(':id')
  async updateRol(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateRolDto,
    @CurrentUser() user: Usuario,
  ) {
    const updated = await this.usersService.updateRol(id, dto.rol, user);
    return { user: updated };
  }
}
