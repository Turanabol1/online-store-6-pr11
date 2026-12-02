import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import type { LoginDto } from './dto/login.dto.js';

export interface LoginResponse {
  access_token: string;
  token_type: 'Bearer';
  expires_in: number;
}

@Injectable()
export class AuthService {
  constructor(private readonly jwtService: JwtService) {}

  async login(dto: LoginDto): Promise<LoginResponse> {
    // Для навчального проєкту облікові дані задаються змінними середовища
    const adminUsername = process.env.ADMIN_USERNAME ?? 'admin';
    const adminPassword = process.env.ADMIN_PASSWORD ?? 'admin123';

    if (dto.username !== adminUsername || dto.password !== adminPassword) {
      throw new UnauthorizedException('Невірний логін або пароль');
    }

    const accessToken = await this.jwtService.signAsync({
      sub: dto.username,
      role: 'admin',
    });

    return {
      access_token: accessToken,
      token_type: 'Bearer',
      expires_in: 3600,
    };
  }
}
