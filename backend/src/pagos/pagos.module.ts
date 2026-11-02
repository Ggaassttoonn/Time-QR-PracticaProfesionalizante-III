import { Module } from '@nestjs/common';
import { PagosService } from './pagos.service';
import { PagosController } from './pagos.controller';
import { PagosRepository } from './pagos.repository';
import { EventosModule } from '../eventos/eventos.module';
import { EntradasModule } from '../entradas/entradas.module';

@Module({
  imports: [EventosModule, EntradasModule],
  providers: [PagosService, PagosRepository],
  controllers: [PagosController],
  exports: [PagosService, PagosRepository],
})
export class PagosModule {}
