import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @IsEmail({}, { message: 'Вкажіть коректну електронну пошту' })
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Пароль є обов’язковим' })
  password: string;
}
