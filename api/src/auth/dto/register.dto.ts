import {
  IsString,
  MinLength,
  IsNotEmpty,
  IsEmail,
  MaxLength,
} from 'class-validator';

export class RegisterDto {
  @IsString() @IsNotEmpty() name: string;
  @IsEmail() email: string;
  @IsString() @MinLength(8) @MaxLength(72) password: string;
}
