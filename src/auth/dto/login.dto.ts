import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({
    description: 'Логін адміністратора',
    example: 'admin',
  })
  @IsString()
  @IsNotEmpty()
  readonly username: string;

  @ApiProperty({
    description: 'Пароль адміністратора',
    example: 'admin123',
  })
  @IsString()
  @IsNotEmpty()
  readonly password: string;
}
