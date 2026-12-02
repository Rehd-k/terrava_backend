import { randomInt } from 'node:crypto';
import {
  BadRequestException,
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import {
  AccountStatus,
  Prisma,
  VerificationStatus,
} from '../generated/client.js';
import type { Env } from '../config/env.validation.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from '../users/users.service.js';
import { UserResponseDto } from '../users/dto/user-response.dto.js';
import type { AuthResponseDto } from './dto/auth-response.dto.js';
import type { ForgotPasswordDto } from './dto/forgot-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { MessageResponseDto } from './dto/message-response.dto.js';
import type { RegisterDto } from './dto/register.dto.js';
import type { ResetPasswordDto } from './dto/reset-password.dto.js';
import type { SocialLoginDto } from './dto/social-login.dto.js';
import { SocialTokenService } from './social-token.service.js';
import { WhatsappService } from './whatsapp.service.js';

const RESET_CODE_TTL_MS = 15 * 60 * 1000;
const RESET_CODE_ATTEMPTS = 5;

const RESET_REQUEST_MESSAGE =
  'If an account exists for that email, a reset code was sent to the WhatsApp number on file.';

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<Env, true>,
    private readonly socialTokens: SocialTokenService,
    private readonly prisma: PrismaService,
    private readonly whatsapp: WhatsappService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponseDto> {
    const existing = await this.usersService.findByEmail(dto.email);
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const user = await this.usersService.create({
        name: dto.name,
        email: dto.email,
        phone: dto.phone,
        accountPurpose: dto.accountPurpose,
        listerRole: dto.listerRole,
        passwordHash,
        verificationStatus: VerificationStatus.PENDING,
      });
      return this.buildAuthResponse(user);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const target = String(error.meta?.target ?? '');
        if (target.includes('phone')) {
          throw new ConflictException(
            'This phone number is already registered',
          );
        }
        throw new ConflictException('Email is already registered');
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthResponseDto> {
    const user = await this.usersService.findByEmail(dto.email);
    if (!user?.passwordHash) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const matches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!matches) {
      throw new UnauthorizedException('Invalid credentials');
    }

    if (user.accountStatus !== AccountStatus.ACTIVE) {
      throw new UnauthorizedException('Account is not active');
    }

    return this.buildAuthResponse(user);
  }

  async requestPasswordReset(
    dto: ForgotPasswordDto,
  ): Promise<MessageResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { email: { equals: dto.email, mode: 'insensitive' } },
    });
    if (!user || user.accountStatus !== AccountStatus.ACTIVE) {
      return { message: RESET_REQUEST_MESSAGE };
    }

    const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
    const codeHash = await bcrypt.hash(code, 12);
    const expiresAt = new Date(Date.now() + RESET_CODE_TTL_MS);
    await this.prisma.$transaction([
      this.prisma.passwordReset.deleteMany({ where: { userId: user.id } }),
      this.prisma.passwordReset.create({
        data: { userId: user.id, codeHash, expiresAt },
      }),
    ]);
    await this.whatsapp.deliverResetCode({
      email: user.email,
      phone: user.phone,
      code,
    });
    return { message: RESET_REQUEST_MESSAGE };
  }

  async resetPassword(dto: ResetPasswordDto): Promise<AuthResponseDto> {
    const user = await this.prisma.user.findFirst({
      where: { email: { equals: dto.email, mode: 'insensitive' } },
    });
    const reset =
      user && user.accountStatus === AccountStatus.ACTIVE
        ? await this.prisma.passwordReset.findFirst({
            where: { userId: user.id, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: 'desc' },
          })
        : null;
    if (!user || !reset) {
      throw new BadRequestException('Invalid or expired code');
    }

    const matches = await bcrypt.compare(dto.code, reset.codeHash);
    if (!matches) {
      const attempts = reset.attempts + 1;
      if (attempts >= RESET_CODE_ATTEMPTS) {
        await this.prisma.passwordReset.delete({ where: { id: reset.id } });
      } else {
        await this.prisma.passwordReset.update({
          where: { id: reset.id },
          data: { attempts },
        });
      }
      throw new BadRequestException('Invalid or expired code');
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);
    const updated = await this.prisma.user.update({
      where: { id: user.id },
      data: {
        passwordHash,
        passwordResets: { deleteMany: {} },
      },
    });
    return this.buildAuthResponse(updated);
  }

  async loginWithGoogle(dto: SocialLoginDto): Promise<AuthResponseDto> {
    const identity = await this.socialTokens.verifyGoogle(dto.idToken);
    return this.loginWithIdentity(identity, dto.name);
  }

  async loginWithApple(dto: SocialLoginDto): Promise<AuthResponseDto> {
    const identity = await this.socialTokens.verifyApple(dto.idToken);
    return this.loginWithIdentity(identity, dto.name);
  }

  private async loginWithIdentity(
    identity: { email: string; name?: string; picture?: string },
    providedName?: string,
  ): Promise<AuthResponseDto> {
    const email = identity.email.toLowerCase();
    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      if (existing.accountStatus !== AccountStatus.ACTIVE) {
        throw new UnauthorizedException('Account is not active');
      }
      return this.buildAuthResponse(existing);
    }

    const user = await this.usersService.create({
      name: displayName(providedName ?? identity.name, email),
      email,
      profileImageUrl: identity.picture,
      verificationStatus: VerificationStatus.PENDING,
    });
    return this.buildAuthResponse(user);
  }

  private async buildAuthResponse(
    user: Parameters<typeof UserResponseDto.from>[0],
  ): Promise<AuthResponseDto> {
    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      accessToken,
      user: UserResponseDto.from(user),
    };
  }
}

function displayName(name: string | undefined, email: string): string {
  const trimmed = name?.trim() ?? '';
  if (trimmed.length >= 2) return trimmed;
  const local = email.split('@')[0]?.trim() ?? '';
  return local.length >= 2 ? local : 'Terrava user';
}
