import {
  Global,
  Logger,
  Module,
  OnModuleDestroy,
  Inject,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Redis } from 'ioredis';
import type { Env } from '../config/env.validation.js';
import { REDIS_CLIENT } from './redis.constants.js';

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      inject: [ConfigService],
      useFactory: (configService: ConfigService<Env, true>): Redis => {
        const logger = new Logger('RedisModule');
        const client = new Redis(
          configService.get('REDIS_URL', { infer: true }),
          {
            maxRetriesPerRequest: null,
            lazyConnect: true,
          },
        );

        client.on('error', (error: Error) => {
          logger.error(`Redis error: ${error.message}`);
        });

        return client;
      },
    },
  ],
  exports: [REDIS_CLIENT],
})
export class RedisModule implements OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly redis: Redis) {}

  async onModuleDestroy(): Promise<void> {
    await this.redis.quit();
  }
}
