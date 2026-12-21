import {
  IsEmail,
  IsNotEmpty,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class RegisterDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(2)
  name: string;

  @IsEmail()
  @IsNotEmpty()
  email: string;

  @IsString()
  @IsNotEmpty({ message: 'Kata sandi tidak boleh kosong' })
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter' })
  @MaxLength(256)
  password: string;

  @IsString()
  @IsNotEmpty()
  phoneNumber: string;
}
