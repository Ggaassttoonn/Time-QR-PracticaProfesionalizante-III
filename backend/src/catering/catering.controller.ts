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
import { CateringService } from './catering.service';
import { CreateCateringDto } from './dto/create-catering.dto';
import { UpdateCateringDto } from './dto/update-catering.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class CateringController {
  constructor(private readonly cateringService: CateringService) {}

  @Get('eventos/:id/catering')
  async listByEvento(
    @CurrentUser() user: Usuario,
    @Param('id') eventoId: string,
  ) {
    const catering = await this.cateringService.listByEvento(user, eventoId);
    return { catering };
  }

  @Post('eventos/:id/catering')
  @Roles('admin', 'organizer')
  async create(
    @CurrentUser() user: Usuario,
    @Param('id') eventoId: string,
    @Body() dto: CreateCateringDto,
  ) {
    const item = await this.cateringService.create(user, eventoId, dto);
    return { catering: item };
  }

  @Get('catering')
  async list(
    @CurrentUser() user: Usuario,
    @Query('evento_id') eventoId?: string,
    @Query('categoria') categoria?: string,
  ) {
    const catering = await this.cateringService.list(user, eventoId, categoria);
    return { catering };
  }

  @Patch('catering/:id')
  @Roles('admin', 'organizer')
  async update(
    @CurrentUser() user: Usuario,
    @Param('id') id: string,
    @Body() dto: UpdateCateringDto,
  ) {
    const item = await this.cateringService.update(user, id, dto);
    return { catering: item };
  }

  @Delete('catering/:id')
  @Roles('admin', 'organizer')
  async remove(@CurrentUser() user: Usuario, @Param('id') id: string) {
    const result = await this.cateringService.remove(user, id);
    return result;
  }
}
