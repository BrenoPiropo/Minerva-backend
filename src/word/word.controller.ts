import { Controller, Get, Query, Param } from '@nestjs/common';
import { WordService } from './word.service';

@Controller('words')
export class WordController {
  constructor(private readonly wordService: WordService) {}

  // Rota: GET /words?difficulty=Beginner
  @Get()
  async getWordsByDifficulty(@Query('difficulty') difficulty: string) {
    return this.wordService.findByDifficulty(difficulty);
  }

  // Rota: GET /words/1
  @Get(':id')
  async getOneWord(@Param('id') id: string) {
    return this.wordService.findOne(+id);
  }
}