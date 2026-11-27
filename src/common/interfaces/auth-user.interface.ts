import { Role } from '../enums/role.enum';

/** Об'єкт, який JwtStrategy.validate() записує у req.user. */
export interface AuthUser {
  id: string;
  email: string;
  role: Role;
}
