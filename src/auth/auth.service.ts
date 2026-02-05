import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshDto } from './dto/refresh.dto';

// Hash password (bcrypt)
// Verify login
// Generate JWT tokens
// Save refresh token

type JwtPayload = {
  sub: string;
  email: string;
  role: Role;
};

@Injectable()
export class AuthService {
  constructor(
    private readonly users: UsersService,
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    const email = dto.email.toLowerCase().trim();

    const existing = await this.users.findByEmail(email);
    if (existing) throw new ConflictException('Email already exists');

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.users.create({
      name: dto.name,
      email,
      passwordHash,
      role: dto.role ?? Role.MEMBER,
    });

    return this.issueTokens(user.id, user.email, user.role);
  }

  async login(dto: LoginDto) {
    const email = dto.email.toLowerCase().trim();

    const user = await this.users.findByEmail(email);
    if (!user) throw new UnauthorizedException('Invalid credentials');

    const ok = await bcrypt.compare(dto.password, user.passwordHash);
    if (!ok) throw new UnauthorizedException('Invalid credentials');

    return this.issueTokens(user.id, user.email, user.role);
  }

  async refresh(dto: RefreshDto) {
    const refreshToken = dto.refreshToken;

    let payload: JwtPayload;
    try {
      payload = await this.jwt.verifyAsync<JwtPayload>(refreshToken, {
        secret: this.getEnvOrThrow('JWT_REFRESH_SECRET'),
      });
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }

    const tokens = await this.prisma.refreshToken.findMany({
      where: {
        userId: payload.sub,
        revoked: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });

    let matchedTokenId: string | null = null;

    for (const t of tokens) {
      const ok = await bcrypt.compare(refreshToken, t.tokenHash);
      if (ok) {
        matchedTokenId = t.id;
        break;
      }
    }

    if (!matchedTokenId) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    await this.prisma.refreshToken.update({
      where: { id: matchedTokenId },
      data: { revoked: true },
    });

    const user = await this.users.findById(payload.sub);
    if (!user) throw new UnauthorizedException('Invalid refresh token');

    return this.issueTokens(user.id, user.email, user.role);
  }

  private async issueTokens(userId: string, email: string, role: Role) {
    const accessSecret = this.getEnvOrThrow('JWT_ACCESS_SECRET');
    const refreshSecret = this.getEnvOrThrow('JWT_REFRESH_SECRET');

    const accessExp = process.env.JWT_ACCESS_EXPIRES_IN || '30m';
    const refreshExp = process.env.JWT_REFRESH_EXPIRES_IN || '7d';

    const payload: JwtPayload = { sub: userId, email, role };

    const accessToken = await this.jwt.signAsync(payload, {
      secret: accessSecret,
      expiresIn: this.parseExpiryToSeconds(accessExp),
    });

    const refreshToken = await this.jwt.signAsync(payload, {
      secret: refreshSecret,
      expiresIn: this.parseExpiryToSeconds(refreshExp),
    });

    // store hashed refresh token
    const tokenHash = await bcrypt.hash(refreshToken, 10);

    // Use refreshExp from env to compute expiry date (supports "7d" or "30m")
    const expiresAt = this.expiryToDate(refreshExp);

    try {
      await this.prisma.refreshToken.create({
        data: { userId, tokenHash, expiresAt },
      });
    } catch (e) {
      // If RefreshToken model/table missing or mismatch, Prisma throws known errors.
      // Throw readable error instead of generic 500.
      if (e instanceof Prisma.PrismaClientKnownRequestError) {
        throw new InternalServerErrorException(
          `Refresh token storage failed (Prisma ${e.code}). Check RefreshToken model/migrations.`,
        );
      }
      throw new InternalServerErrorException(
        'Refresh token storage failed. Check RefreshToken table and migrations.',
      );
    }

    return { accessToken, refreshToken };
  }

  private getEnvOrThrow(key: string): string {
    const v = process.env[key];
    if (!v || v.trim().length === 0) {
      throw new InternalServerErrorException(
        `${key} missing in .env (project root)`,
      );
    }
    return v;
  }

  private parseExpiryToSeconds(exp: string): number {
    // supports formats like "7d", "15m", "1h"
    const value = Number(exp.slice(0, -1));
    const unit = exp.slice(-1);

    if (!Number.isFinite(value) || value <= 0) {
      // fallback 7 days
      return 7 * 24 * 60 * 60;
    }

    switch (unit) {
      case 'm':
        return value * 60;
      case 'h':
        return value * 60 * 60;
      case 'd':
        return value * 24 * 60 * 60;
      default:
        // fallback 7 days
        return 7 * 24 * 60 * 60;
    }
  }

  private expiryToDate(exp: string): Date {
    // supports formats like "7d", "15m", "1h"
    const seconds = this.parseExpiryToSeconds(exp);
    return new Date(Date.now() + seconds * 1000);
  }
}
