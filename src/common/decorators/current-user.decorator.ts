import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { AuthUser } from '../interfaces/auth-user.interface';

/**
 * @CurrentUser()        -> весь об'єкт користувача з req.user
 * @CurrentUser('id')    -> окреме поле (id, email або role)
 */
export const CurrentUser = createParamDecorator(
  (field: keyof AuthUser | undefined, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    const user: AuthUser | undefined = request.user;
    return field ? user?.[field] : user;
  },
);
