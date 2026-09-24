import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import * as bcrypt from 'bcryptjs'
import * as jwt from 'jsonwebtoken'
import { SignOptions } from 'jsonwebtoken'
import { UsersRepository } from '../users/users.repository'
import { Usuario, UsuarioPublico, JwtPayload } from '../common/domain.types'

@Injectable()
export class AuthService {
  private readonly jwtSecret: string
  private readonly jwtExpiresIn: string

  constructor(
    private readonly usersRepository: UsersRepository,
    private readonly configService: ConfigService,
  ) {
    this.jwtSecret = this.configService.getOrThrow<string>('JWT_SECRET')
    this.jwtExpiresIn = this.configService.get<string>('JWT_EXPIRES_IN', '60m')
  }

  hashPassword(password: string): string {
    return bcrypt.hashSync(password, 10)
  }

  comparePassword(password: string, hash: string): boolean {
    return bcrypt.compareSync(password, hash)
  }

  signToken(user: Usuario): string {
    const options: SignOptions = { expiresIn: this.jwtExpiresIn as SignOptions['expiresIn'] }
    return jwt.sign({ sub: user.id, email: user.email, rol: user.rol }, this.jwtSecret, options)
  }

  verifyToken(token: string): JwtPayload {
    return jwt.verify(token, this.jwtSecret) as JwtPayload
  }

  toPublicUser(user: Usuario): UsuarioPublico {
    return {
      id: user.id,
      email: user.email,
      name: user.nombre,
      rol: user.rol,
    }
  }

  async login(email: string, password: string) {
    const user = await this.usersRepository.findByEmail(email)
    if (!user || !this.comparePassword(password, user.password_hash)) {
      throw new UnauthorizedException('Credenciales invalidas')
    }
    const token = this.signToken(user)
    return { token, user: this.toPublicUser(user) }
  }

  async register(email: string, password: string, nombre: string) {
    const existing = await this.usersRepository.findByEmail(email)
    if (existing) {
      throw new ConflictException('El email ya esta registrado')
    }
    const user = await this.usersRepository.create(
      email,
      this.hashPassword(password),
      nombre || email.split('@')[0],
      'participant',
    )
    const token = this.signToken(user)
    return { token, user: this.toPublicUser(user) }
  }
}
