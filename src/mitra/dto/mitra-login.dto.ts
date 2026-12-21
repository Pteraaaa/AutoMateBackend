import { IsNotEmpty, IsString, MaxLength, MinLength } from 'class-validator';

export class MitraLoginDto {
  @IsString({ message: 'Partner ID wajib diisi' })
  @IsNotEmpty({ message: 'Partner ID tidak boleh kosong' })
  @MaxLength(100)
  partnerId!: string;

  @IsString({ message: 'Kata sandi wajib diisi' })
  @IsNotEmpty({ message: 'Kata sandi tidak boleh kosong' })
  @MinLength(8, { message: 'Kata sandi minimal 8 karakter' })
  @MaxLength(256)
  password!: string;
}
