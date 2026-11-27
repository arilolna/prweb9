import { SetMetadata } from '@nestjs/common';
import { Role } from '../enums/role.enum';

export const ROLES_KEY = 'roles';

/** Записує перелік ролей, яким дозволено викликати обробник. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
