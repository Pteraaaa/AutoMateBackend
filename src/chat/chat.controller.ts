import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query, Request, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { ChatService } from './chat.service.js';
import {
  AnswerEstimateDto,
  CreateConversationDto,
  CreateEstimateDto,
  OpenCustomerChatDto,
  SendMessageDto,
} from './dto/chat.dto.js';

@Controller('chat')
@UseGuards(JwtAuthGuard)
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('conversations')
  list(@Request() req: any) {
    return this.chat.listConversations(req.user.userId);
  }

  @Get('workshop/conversations')
  listForWorkshop(@Request() req: any) {
    return this.chat.listForWorkshop(req.user.userId);
  }

  @Post('workshop/conversations')
  openForWorkshop(@Request() req: any, @Body() dto: OpenCustomerChatDto) {
    return this.chat.openForWorkshop(req.user.userId, dto.customerId);
  }

  @Post('conversations')
  create(@Request() req: any, @Body() dto: CreateConversationDto) {
    return this.chat.getOrCreate(req.user.userId, dto);
  }

  @Get('conversations/:id/messages')
  messages(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Query('after') after?: string,
  ) {
    return this.chat.messages(req.user.userId, id, after ? Number(after) : undefined);
  }

  @Post('conversations/:id/messages')
  send(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: SendMessageDto,
  ) {
    return this.chat.send(req.user.userId, id, dto.text);
  }

  @Patch('conversations/:id/read')
  read(@Request() req: any, @Param('id', ParseIntPipe) id: number) {
    return this.chat.markRead(req.user.userId, id);
  }

  @Patch('read-all')
  readAll(@Request() req: any) {
    return this.chat.markAllRead(req.user.userId);
  }

  @Post('conversations/:id/estimates')
  createEstimate(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: CreateEstimateDto,
  ) {
    return this.chat.createEstimate(req.user.userId, id, dto);
  }

  @Patch('messages/:id/estimate')
  answer(
    @Request() req: any,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: AnswerEstimateDto,
  ) {
    return this.chat.answerEstimate(req.user.userId, id, dto.approved);
  }
}
