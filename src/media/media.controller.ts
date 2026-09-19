import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import type { AuthenticatedUser } from '../common/interfaces/authenticated-user.interface.js';
import { CreateMediaDto } from './dto/create-media.dto.js';
import { ImageKitAuthDto } from './dto/imagekit-auth.dto.js';
import { MediaResponseDto } from './dto/media-response.dto.js';
import { MediaService } from './media.service.js';

@ApiTags('media')
@ApiBearerAuth()
@Controller('media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Get('imagekit/auth')
  @ApiOkResponse({ type: ImageKitAuthDto })
  getImageKitAuth(): ImageKitAuthDto {
    return this.mediaService.getUploadAuthentication();
  }

  @Post()
  @ApiCreatedResponse({ type: MediaResponseDto })
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateMediaDto,
  ): Promise<MediaResponseDto> {
    return this.mediaService.create(user.id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ): Promise<void> {
    return this.mediaService.remove(user.id, id);
  }
}
