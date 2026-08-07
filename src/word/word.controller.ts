import { Controller, Get, Query, Param, Post } from '@nestjs/common';
import { WordService } from './word.service';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';

@Controller('words')
export class WordController {
  constructor(private readonly wordService: WordService) {}

  @Public()
  @Get()
  async getWords(
    @Query('difficulty') difficulty?: string,
    @Query('category') category?: string,
    @Query('limit') limit?: string,
  ) {
    return this.wordService.findWords(difficulty, category, limit ? +limit : 20);
  }

  // Rota de Prática inteligente: Garante que as palavras NÃO se repitam com frequência para o usuário
  @Get('pratica')
  async getWordsForPractice(
    @CurrentUser() user: Usuario,
    @Query('difficulty') difficulty?: string,
    @Query('limit') limit?: string,
  ) {
    return this.wordService.findUnseenWordsForUser(user.id_usuario, difficulty, limit ? +limit : 10);
  }

  @Public()
  @Post('seed')
  async seedWords() {
    return this.wordService.seedWords();
  }

  @Post('ai-tutor')
  async chatWithAiTutor(
    @Query('message') message?: string,
    @Param() body?: any
  ) {
    const userMsg = message || body?.message || body?.userMessage || "Hello";
    const history = body?.history || [];
    return this.wordService.chatWithAiTutor(userMsg, history);
  }

  @Get(':id')
  async getOneWord(@Param('id') id: string) {
    return this.wordService.findOne(+id);
  }
}