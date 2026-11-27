import { Role } from '../../common/enums/role.enum';

export interface JwtPayload {
  sub: string;
  email: string;
  role: Role;
  /** Унікальний ідентифікатор токена: гарантує, що кожен виданий токен відрізняється. */
  jti?: string;
}
