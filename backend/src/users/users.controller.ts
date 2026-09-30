import { Controller, Get, Patch, Param, Body, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service';
import { UpdateRolDto } from './dto/update-rol.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller('usuarios')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('admin')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  async list() {
    const usuarios = await this.usersService.list();
    return { usuarios };
  }

  @Patch(':id')
  async updateRol(
    @Param('id') id: string,
    @Body() dto: UpdateRolDto,
    @CurrentUser() user: Usuario,
  ) {
    const usuario = await this.usersService.updateRol(id, dto.rol, user);
    return { usuario };
  }
}
