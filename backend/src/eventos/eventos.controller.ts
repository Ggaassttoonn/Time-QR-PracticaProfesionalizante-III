import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
  UseInterceptors,
  UploadedFile,
  HttpCode,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { diskStorage } from 'multer';
import path from 'path';
import { randomBytes } from 'crypto';
import { EventosService } from './eventos.service';
import { CreateEventoDto } from './dto/create-evento.dto';
import { UpdateEventoDto } from './dto/update-evento.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Usuario, EventoEstado } from '../common/domain.types';

const EVENTO_ESTADOS: EventoEstado[] = ['borrador', 'publicado', 'cancelado'];
const IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

function randomImageName(file: Express.Multer.File) {
  const ext = path.extname(file.originalname).toLowerCase() || '.png';
  return `${Date.now()}-${randomBytes(6).toString('hex')}${ext}`;
}

@Controller('eventos')
@UseGuards(JwtAuthGuard, RolesGuard)
export class EventosController {
  constructor(private readonly eventosService: EventosService) {}

  @Get()
  async list(@CurrentUser() user: Usuario, @Query('estado') estado?: string) {
    const validEstado =
      estado && EVENTO_ESTADOS.includes(estado as EventoEstado)
        ? (estado as EventoEstado)
        : undefined;
    const eventos = await this.eventosService.list(user, validEstado);
    return { eventos };
  }

  @Post()
  @Roles('admin', 'organizer')
  async create(@CurrentUser() user: Usuario, @Body() dto: CreateEventoDto) {
    const evento = await this.eventosService.create(user, dto);
    return { evento };
  }

  @Get(':id')
  async getById(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const evento = await this.eventosService.getById(user, id);
    return { evento };
  }

  @Patch(':id')
  @Roles('admin', 'organizer')
  async update(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body() dto: UpdateEventoDto,
  ) {
    const evento = await this.eventosService.update(user, id, dto);
    return { evento };
  }

  @Post(':id/publicar')
  @HttpCode(200)
  @Roles('admin', 'organizer')
  async publicar(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const evento = await this.eventosService.publicar(user, id);
    return { evento };
  }

  @Post(':id/cancelar')
  @HttpCode(200)
  @Roles('admin', 'organizer')
  async cancelar(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const evento = await this.eventosService.cancelar(user, id);
    return { evento };
  }

  @Post(':id/imagen')
  @Roles('admin', 'organizer')
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: diskStorage({
        destination: path.join(process.cwd(), 'uploads'),
        filename: (_req, file, cb) => cb(null, randomImageName(file)),
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!IMAGE_MIMES.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              'Solo se permiten imágenes (JPG, PNG, WEBP, GIF)',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async updateImagen(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Debe enviar un archivo de imagen');
    }
    const evento = await this.eventosService.updateImagen(
      user,
      id,
      `/api/uploads/${file.filename}`,
    );
    return { evento };
  }

  @Post(':id/ticket-imagen')
  @Roles('admin', 'organizer')
  @UseInterceptors(
    FileInterceptor('imagen', {
      storage: diskStorage({
        destination: path.join(process.cwd(), 'uploads'),
        filename: (_req, file, cb) => cb(null, randomImageName(file)),
      }),
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) => {
        if (!IMAGE_MIMES.includes(file.mimetype)) {
          return cb(
            new BadRequestException(
              'Solo se permiten imǭgenes (JPG, PNG, WEBP, GIF)',
            ),
            false,
          );
        }
        cb(null, true);
      },
    }),
  )
  async updateTicketImagen(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    if (!file) {
      throw new BadRequestException('Debe enviar un archivo de imagen');
    }
    const evento = await this.eventosService.updateTicketImagen(
      user,
      id,
      `/api/uploads/${file.filename}`,
    );
    return { evento };
  }

  @Delete(':id')
  @Roles('admin', 'organizer')
  async remove(
    @CurrentUser() user: Usuario,
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
  ) {
    const evento = await this.eventosService.remove(user, id);
    return { evento };
  }
}
