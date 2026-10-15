import { Module } from '@nestjs/common';
import { StatsService } from './stats.service';
import { StatsController } from './stats.controller';
import { EventosModule } from '../eventos/eventos.module';

@Module({
  imports: [EventosModule],
  providers: [StatsService],
  controllers: [StatsController],
})
export class StatsModule {}
