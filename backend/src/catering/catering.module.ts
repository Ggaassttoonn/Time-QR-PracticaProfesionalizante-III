import { Module } from '@nestjs/common';
import { CateringService } from './catering.service';
import { CateringController } from './catering.controller';
import { CateringRepository } from './catering.repository';
import { EventosModule } from '../eventos/eventos.module';

@Module({
  imports: [EventosModule],
  providers: [CateringService, CateringRepository],
  controllers: [CateringController],
  exports: [CateringService, CateringRepository],
})
export class CateringModule {}
