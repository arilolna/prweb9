import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';

/** Позначає маршрут відкритим: глобальний JwtAuthGuard пропускає його без токена. */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
