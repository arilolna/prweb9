import { IsEmail, IsString, Matches, MinLength } from 'class-validator';

export class RegisterDto {
  @IsEmail({}, { message: 'Вкажіть коректну електронну пошту' })
  email: string;

  @IsString()
  @MinLength(6, { message: 'Пароль має містити щонайменше 6 символів' })
  @Matches(/^(?=.*\p{L})(?=.*\d).+$/u, {
    message: 'Пароль має містити щонайменше одну літеру та одну цифру',
  })
  password: string;
}
