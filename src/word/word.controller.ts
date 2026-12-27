import { Controller, Get, Query, Param, Post, UseGuards, BadRequestException, ParseIntPipe } from '@nestjs/common';
import { WordService } from './word.service';
import { Public } from '../auth/decorators/public.decorator';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';
import { AdminGuard } from '../auth/guards/admin.guard';

export function wordLimit(value:unknown, fallback:number) {
  if(value===undefined)return fallback;
  if(typeof value!=='string'||!/^\d{1,3}$/.test(value)||Number(value)<1||Number(value)>100)throw new BadRequestException('Limite deve ser de 1 a 100.');
  return Number(value);
}
function filter(value:unknown){
  if(value===undefined)return undefined;
  if(typeof value!=='string'||value.length>100)throw new BadRequestException('Filtro invalido.');
  return value;
}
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
    return this.wordService.findWords(filter(difficulty), filter(category), wordLimit(limit,20));
  }

  // Rota de Prática inteligente: Garante que as palavras NÃO se repitam com frequência para o usuário
  @Get('pratica')
  async getWordsForPractice(
    @CurrentUser() user: Usuario,
    @Query('difficulty') difficulty?: string,
    @Query('limit') limit?: string,
  ) {
    return this.wordService.findUnseenWordsForUser(user.id_usuario, filter(difficulty), wordLimit(limit,10));
  }

  @UseGuards(AdminGuard)
  @Post('seed')
  async seedWords() {
    return this.wordService.seedWords();
  }

  @Get(':id')
  async getOneWord(@Param('id',ParseIntPipe) id: number) {
    if(id<1)throw new BadRequestException('ID invalido.');
    return this.wordService.findOne(id);
  }
}
