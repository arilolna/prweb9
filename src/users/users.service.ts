import {
  Injectable,
  Logger,
  NotFoundException,
  OnApplicationBootstrap,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { UserEntity } from './entities/user.entity';

export const SALT_ROUNDS = 10;

/** Користувач без секретних полів (те, що можна віддавати клієнту). */
export type SafeUser = Omit<UserEntity, 'passwordHash' | 'hashedRefreshToken'>;

@Injectable()
export class UsersService implements OnApplicationBootstrap {
  private readonly logger = new Logger(UsersService.name);

  constructor(
    @InjectRepository(UserEntity)
    private readonly usersRepository: Repository<UserEntity>,
    private readonly config: ConfigService,
  ) {}

  /** Створює службові облікові записи ADMIN та PHARMACIST, якщо їх ще немає. */
  async onApplicationBootstrap(): Promise<void> {
    await this.seedUser(
      this.config.get<string>('SEED_ADMIN_EMAIL', 'admin@pharmacy.local'),
      this.config.get<string>('SEED_ADMIN_PASSWORD', 'Admin123!'),
      Role.ADMIN,
    );
    await this.seedUser(
      this.config.get<string>('SEED_PHARMACIST_EMAIL', 'pharmacist@pharmacy.local'),
      this.config.get<string>('SEED_PHARMACIST_PASSWORD', 'Pharm123!'),
      Role.PHARMACIST,
    );
  }

  private async seedUser(email: string, password: string, role: Role): Promise<void> {
    if (await this.findByEmail(email)) {
      return;
    }
    await this.create(email, password, role);
    this.logger.log(`Створено службовий обліковий запис ${role}: ${email}`);
  }

  async create(email: string, password: string, role: Role = Role.PATIENT): Promise<UserEntity> {
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = this.usersRepository.create({
      email: email.toLowerCase(),
      passwordHash,
      role,
    });
    return this.usersRepository.save(user);
  }

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { email: email.toLowerCase() } });
  }

  findById(id: string): Promise<UserEntity | null> {
    return this.usersRepository.findOne({ where: { id } });
  }

  async findAll(): Promise<SafeUser[]> {
    const users = await this.usersRepository.find({ order: { createdAt: 'ASC' } });
    return users.map((user) => this.toSafe(user));
  }

  async setRefreshTokenHash(userId: string, hash: string | null): Promise<void> {
    await this.usersRepository.update(userId, { hashedRefreshToken: hash });
  }

  async updateRole(userId: string, role: Role): Promise<SafeUser> {
    const user = await this.findById(userId);
    if (!user) {
      throw new NotFoundException('Користувача не знайдено');
    }
    user.role = role;
    return this.toSafe(await this.usersRepository.save(user));
  }

  toSafe(user: UserEntity): SafeUser {
    const { passwordHash, hashedRefreshToken, ...safe } = user;
    return safe;
  }
}
