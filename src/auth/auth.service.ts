import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomUUID } from 'crypto';
import { SALT_ROUNDS, SafeUser, UsersService } from '../users/users.service';
import { UserEntity } from '../users/entities/user.entity';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  /** Реєстрація: роль завжди PATIENT. Підвищити роль може лише ADMIN (PATCH /users/:id/role). */
  async register(dto: RegisterDto): Promise<SafeUser> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Користувач з такою електронною поштою вже існує');
    }
    const user = await this.usersService.create(dto.email, dto.password);
    return this.usersService.toSafe(user);
  }

  async login(dto: LoginDto): Promise<TokenPair> {
    const user = await this.usersService.findByEmail(dto.email);
    const passwordValid = user && (await bcrypt.compare(dto.password, user.passwordHash));
    if (!user || !passwordValid) {
      throw new UnauthorizedException('Невірна електронна пошта або пароль');
    }
    return this.issueTokens(user);
  }

  /**
   * Ротація токенів: старий refresh токен перестає діяти одразу після видачі нової пари.
   * Якщо надходить уже використаний (застарілий) токен, сесію повністю відкликаємо.
   */
  async refresh(refreshToken: string | undefined): Promise<TokenPair> {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh токен відсутній');
    }

    let payload: JwtPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Refresh токен недійсний або прострочений');
    }

    const user = await this.usersService.findById(payload.sub);
    if (!user || !user.hashedRefreshToken) {
      throw new UnauthorizedException('Сесію завершено. Увійдіть повторно');
    }

    const matches = await bcrypt.compare(this.digest(refreshToken), user.hashedRefreshToken);
    if (!matches) {
      await this.usersService.setRefreshTokenHash(user.id, null);
      throw new UnauthorizedException('Refresh токен відкликано. Увійдіть повторно');
    }

    return this.issueTokens(user);
  }

  /** Вихід: очищаємо хеш refresh токена в базі. */
  async logout(userId: string): Promise<void> {
    await this.usersService.setRefreshTokenHash(userId, null);
  }

  async getProfile(userId: string): Promise<SafeUser> {
    const user = await this.usersService.findById(userId);
    if (!user) {
      throw new UnauthorizedException('Користувача не існує');
    }
    return this.usersService.toSafe(user);
  }

  /** Видає нову пару токенів і зберігає bcrypt-хеш refresh токена. */
  private async issueTokens(user: UserEntity): Promise<TokenPair> {
    const claims = { sub: user.id, email: user.email, role: user.role };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { ...claims, jti: randomUUID() },
        {
          secret: this.config.getOrThrow<string>('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES', '15m'),
        },
      ),
      this.jwtService.signAsync(
        { ...claims, jti: randomUUID() },
        {
          secret: this.config.getOrThrow<string>('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES', '7d'),
        },
      ),
    ]);

    const hash = await bcrypt.hash(this.digest(refreshToken), SALT_ROUNDS);
    await this.usersService.setRefreshTokenHash(user.id, hash);

    return { accessToken, refreshToken };
  }

  /**
   * bcrypt враховує лише перші 72 байти вхідного рядка, а початок JWT (заголовок і початок
   * payload) у токенів одного користувача однаковий. Тому спершу беремо SHA-256 від токена
   * (64 hex-символи) і вже його хешуємо через bcrypt.
   */
  private digest(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
