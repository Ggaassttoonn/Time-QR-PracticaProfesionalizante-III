import { Controller, Get, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { BilleteraService } from './billetera.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario } from '../common/domain.types';

@Controller('billetera')
@UseGuards(JwtAuthGuard)
export class BilleteraController {
  constructor(private readonly billeteraService: BilleteraService) {}

  @Get()
  async obtener(@CurrentUser() user: Usuario, @Req() req: Request) {
    const origin = `${req.protocol}://${req.get('host')}`;
    return this.billeteraService.obtener(user, origin);
  }
}
