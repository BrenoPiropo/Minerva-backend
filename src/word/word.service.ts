import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Word } from '../entities/word.entity';

@Injectable()
export class WordService {
  constructor(
    @InjectRepository(Word)
    private wordRepository: Repository<Word>,
  ) {}

  // Retorna todas as palavras de uma dificuldade (Ex: Beginner)
  async findByDifficulty(difficulty: string): Promise<Word[]> {
    return await this.wordRepository.find({
      where: { dificuldade: difficulty },
    });
  }

  // Busca uma única palavra pelo ID
  async findOne(id: number): Promise<Word> {
    return await this.wordRepository.findOneBy({ idWord: id });
  }
}