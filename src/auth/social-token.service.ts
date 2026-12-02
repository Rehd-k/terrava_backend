import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import type { Env } from '../config/env.validation.js';

export type SocialIdentity = {
  email: string;
  name?: string;
  picture?: string;
};

const googleKeys = createRemoteJWKSet(
  new URL('https://www.googleapis.com/oauth2/v3/certs'),
);
const appleKeys = createRemoteJWKSet(
  new URL('https://appleid.apple.com/auth/keys'),
);

@Injectable()
export class SocialTokenService {
  constructor(private readonly configService: ConfigService<Env, true>) {}

  async verifyGoogle(idToken: string): Promise<SocialIdentity> {
    const audience = this.audiences('GOOGLE_CLIENT_IDS');
    if (audience.length === 0) {
      throw new UnauthorizedException('Google sign-in is not configured');
    }

    const { payload } = await jwtVerify(idToken, googleKeys, {
      issuer: ['https://accounts.google.com', 'accounts.google.com'],
      audience,
    }).catch(() => {
      throw new UnauthorizedException('Google sign-in could not be verified');
    });

    const email = stringClaim(payload.email);
    if (!email || payload.email_verified !== true) {
      throw new UnauthorizedException('Google did not share a verified email');
    }

    return {
      email,
      name: stringClaim(payload.name),
      picture: stringClaim(payload.picture),
    };
  }

  async verifyApple(idToken: string): Promise<SocialIdentity> {
    const audience = this.audiences('APPLE_CLIENT_IDS');
    if (audience.length === 0) {
      throw new UnauthorizedException('Apple sign-in is not configured');
    }

    const { payload } = await jwtVerify(idToken, appleKeys, {
      issuer: 'https://appleid.apple.com',
      audience,
    }).catch(() => {
      throw new UnauthorizedException('Apple sign-in could not be verified');
    });

    const email = stringClaim(payload.email);
    if (!email) {
      throw new UnauthorizedException('Apple did not share an email');
    }

    return { email };
  }

  private audiences(key: 'GOOGLE_CLIENT_IDS' | 'APPLE_CLIENT_IDS'): string[] {
    return (this.configService.get(key, { infer: true }) ?? '')
      .split(',')
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
  }
}

function stringClaim(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim().length > 0
    ? value.trim()
    : undefined;
}
