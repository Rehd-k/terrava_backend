import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { ConversationSummaryDto } from './dto/conversation-summary.dto.js';
import {
  CreateConversationDto,
  StartRoommateConversationDto,
} from './dto/create-conversation.dto.js';
import { ListMessagesQueryDto } from './dto/list-messages-query.dto.js';
import { MessageDto } from './dto/message.dto.js';
import { MessagePageDto } from './dto/message-page.dto.js';
import { SendMessageDto } from './dto/send-message.dto.js';
import { UnreadCountDto } from './dto/unread-count.dto.js';
import { MessagingService } from './messaging.service.js';

@ApiTags('messaging')
@ApiBearerAuth()
@Controller('messaging')
export class MessagingController {
  constructor(private readonly messagingService: MessagingService) {}

  @Get('conversations')
  @ApiOperation({ summary: 'Inbox of listing inquiry threads' })
  @ApiOkResponse({ type: [ConversationSummaryDto] })
  listConversations(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<ConversationSummaryDto[]> {
    return this.messagingService.listConversations(user.id);
  }

  @Get('unread-count')
  @ApiOperation({ summary: 'Total unread inquiry messages' })
  @ApiOkResponse({ type: UnreadCountDto })
  async unreadCount(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<UnreadCountDto> {
    return { count: await this.messagingService.unreadTotal(user.id) };
  }

  @Post('conversations')
  @ApiOperation({
    summary: 'Start or resume a listing inquiry with the lister',
  })
  @ApiCreatedResponse({ type: ConversationSummaryDto })
  startConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateConversationDto,
  ): Promise<ConversationSummaryDto> {
    return this.messagingService.startConversation(user.id, dto);
  }

  @Post('conversations/roommate')
  @ApiOperation({
    summary: 'Start or reopen the roommate thread with another account',
  })
  @ApiCreatedResponse({ type: ConversationSummaryDto })
  startRoommateConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: StartRoommateConversationDto,
  ): Promise<ConversationSummaryDto> {
    return this.messagingService.startRoommateConversation(user.id, dto);
  }

  @Get('conversations/:id')
  @ApiOperation({ summary: 'Conversation header for a thread' })
  @ApiOkResponse({ type: ConversationSummaryDto })
  getConversation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ConversationSummaryDto> {
    return this.messagingService.getConversation(user.id, id);
  }

  @Get('conversations/:id/messages')
  @ApiOperation({ summary: 'Paginated messages, oldest of the page first' })
  @ApiOkResponse({ type: MessagePageDto })
  listMessages(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Query() query: ListMessagesQueryDto,
  ): Promise<MessagePageDto> {
    return this.messagingService.listMessages(user.id, id, query);
  }

  @Post('conversations/:id/messages')
  @ApiOperation({ summary: 'Send a message in a thread' })
  @ApiCreatedResponse({ type: MessageDto })
  sendMessage(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: SendMessageDto,
  ): Promise<MessageDto> {
    return this.messagingService.sendMessage(user.id, id, dto.body);
  }

  @Post('conversations/:id/read')
  @ApiOperation({ summary: 'Mark a thread as read' })
  @ApiOkResponse({ type: ConversationSummaryDto })
  markRead(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<ConversationSummaryDto> {
    return this.messagingService.markRead(user.id, id);
  }
}
