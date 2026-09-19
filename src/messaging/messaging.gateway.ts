import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import type { Server, Socket } from 'socket.io';
import type { Env } from '../config/env.validation.js';
import type { ConversationSummaryDto } from './dto/conversation-summary.dto.js';
import type { MessageDto } from './dto/message.dto.js';

@WebSocketGateway({
  cors: { origin: true, credentials: true },
  namespace: '/realtime',
})
export class MessagingGateway
  implements OnGatewayConnection, OnGatewayDisconnect
{
  private readonly logger = new Logger(MessagingGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService<Env, true>,
  ) {}

  async handleConnection(client: Socket): Promise<void> {
    try {
      const token = this.extractToken(client);
      const payload = await this.jwtService.verifyAsync<{ sub: string }>(
        token,
        {
          secret: this.configService.get('JWT_SECRET', { infer: true }),
        },
      );
      client.data.userId = payload.sub;
      await client.join(this.userRoom(payload.sub));
    } catch {
      this.logger.warn(`Rejected unauthenticated socket ${client.id}`);
      client.disconnect(true);
    }
  }

  handleDisconnect(client: Socket): void {
    this.logger.debug(`Socket disconnected ${client.id}`);
  }

  emitNewMessage(userIds: string[], message: MessageDto): void {
    if (!this.server) {
      return;
    }
    for (const userId of new Set(userIds)) {
      this.server.to(this.userRoom(userId)).emit('message:new', message);
    }
  }

  emitConversationUpdated(
    userIds: Array<{ userId: string; summary: ConversationSummaryDto }>,
  ): void {
    if (!this.server) {
      return;
    }
    for (const { userId, summary } of userIds) {
      this.server
        .to(this.userRoom(userId))
        .emit('conversation:updated', summary);
    }
  }

  private userRoom(userId: string): string {
    return `user:${userId}`;
  }

  private extractToken(client: Socket): string {
    const authToken = client.handshake.auth?.token;
    if (typeof authToken === 'string' && authToken.length > 0) {
      return authToken.replace(/^Bearer\s+/i, '');
    }

    const header = client.handshake.headers.authorization;
    if (typeof header === 'string' && header.startsWith('Bearer ')) {
      return header.slice(7);
    }

    throw new Error('Missing token');
  }
}
