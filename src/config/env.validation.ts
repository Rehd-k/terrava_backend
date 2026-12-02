import { plainToInstance, Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Min,
  MinLength,
  validateSync,
} from 'class-validator';

export class EnvironmentVariables {
  @IsIn(['development', 'production', 'test'])
  NODE_ENV: 'development' | 'production' | 'test';

  @Type(() => Number)
  @IsInt()
  @Min(1)
  PORT: number;

  @IsString()
  CORS_ORIGIN: string;

  @IsString()
  DATABASE_URL: string;

  @IsString()
  REDIS_URL: string;

  @IsString()
  @MinLength(16)
  JWT_SECRET: string;

  @IsString()
  JWT_EXPIRES_IN: string;

  @IsString()
  IMAGEKIT_PUBLIC_KEY: string;

  @IsString()
  IMAGEKIT_PRIVATE_KEY: string;

  @IsString()
  IMAGEKIT_URL_ENDPOINT: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_TTL: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  THROTTLE_LIMIT: number;

  @IsOptional()
  @IsString()
  GOOGLE_CLIENT_IDS?: string;

  @IsOptional()
  @IsString()
  APPLE_CLIENT_IDS?: string;

  /// WhatsApp Cloud API token. When blank, reset codes are printed to the log.
  @IsOptional()
  @IsString()
  WHATSAPP_TOKEN?: string;

  /// WhatsApp Cloud API phone number id. Required together with the token.
  @IsOptional()
  @IsString()
  WHATSAPP_PHONE_NUMBER_ID?: string;
}

export type Env = EnvironmentVariables;

export function validateEnv(config: Record<string, unknown>): Env {
  const validated = plainToInstance(EnvironmentVariables, config, {
    enableImplicitConversion: true,
  });

  const errors = validateSync(validated, {
    skipMissingProperties: false,
    whitelist: true,
    forbidNonWhitelisted: false,
  });

  if (errors.length > 0) {
    const messages = errors
      .map((error) => Object.values(error.constraints ?? {}).join(', '))
      .join('; ');
    throw new Error(`Environment validation failed: ${messages}`);
  }

  return validated;
}
