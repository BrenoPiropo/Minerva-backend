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

  // Suppress exact duplicate entries in new practice without deleting IDs referenced by reviews.
  private distinctWords = `NOT EXISTS (SELECT 1 FROM word w2 WHERE w2.idWord < w.idWord
    AND LOWER(TRIM(w2.nome))=LOWER(TRIM(w.nome))
    AND LOWER(TRIM(w2.traducao))=LOWER(TRIM(w.traducao))
    AND w2.dificuldade=w.dificuldade AND w2.categoria=w.categoria
    AND COALESCE(TRIM(w2.exemplo),'')=COALESCE(TRIM(w.exemplo),''))`;
  /**
   * Retorna palavras com suporte a filtros e ordenação aleatória.
   */
  async findWords(
    difficulty?: string,
    category?: string,
    limit: number = 20,
  ): Promise<Word[]> {
    const query = this.wordRepository
      .createQueryBuilder('w')
      .where(this.distinctWords);

    if (difficulty) {
      query.andWhere('w.dificuldade = :difficulty', { difficulty });
    }

    if (category) {
      query.andWhere('w.categoria = :category', { category });
    }

    // Ordenação aleatória para evitar repetição sequencial de palavras
    query.orderBy('RAND()').limit(limit);

    return await query.getMany();
  }

  /**
   * Retorna palavras não praticadas (ou menos acertadas) pelo usuário.
   * Evita repetição frequente de palavras já dominadas pelo usuário.
   */
  async findUnseenWordsForUser(
    usuarioId: number,
    difficulty?: string,
    limit: number = 10,
  ): Promise<Word[]> {
    const query = this.wordRepository
      .createQueryBuilder('w')
      .leftJoin(
        'usuario_word_status',
        'status',
        'status.fk_word = w.idWord AND status.fk_usuario = :usuarioId',
        { usuarioId },
      )
      .where(this.distinctWords);

    if (difficulty) {
      query.andWhere('w.dificuldade = :difficulty', { difficulty });
    }

    // Prioriza palavras não praticadas (onde status.acertos é NULL) ou com menos acertos
    query.orderBy('status.acertos', 'ASC').addOrderBy('RAND()').limit(limit);

    return await query.getMany();
  }

  /**
   * Retorna todas as palavras de uma dificuldade.
   */
  async findByDifficulty(difficulty: string): Promise<Word[]> {
    return await this.findWords(difficulty, undefined, 50);
  }

  /**
   * Busca uma única palavra pelo ID.
   */
  async findOne(id: number): Promise<Word> {
    return await this.wordRepository.findOneBy({ idWord: id });
  }

  /**
   * Popula o banco com 60 palavras essenciais em inglês divididas por nível e categoria.
   */
  async seedWords(): Promise<{ count: number; message: string }> {
    const wordList = [
      // === BEGINNER ===
      {
        nome: 'Hello',
        traducao: 'Olá',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'Hello, how are you today?',
      },
      {
        nome: 'Thank you',
        traducao: 'Obrigado(a)',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'Thank you very much for your support.',
      },
      {
        nome: 'Book',
        traducao: 'Livro',
        dificuldade: 'Beginner',
        categoria: 'Academic',
        exemplo: 'She is reading an interesting book.',
      },
      {
        nome: 'Water',
        traducao: 'Água',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'Please give me a glass of water.',
      },
      {
        nome: 'Computer',
        traducao: 'Computador',
        dificuldade: 'Beginner',
        categoria: 'Tech',
        exemplo: 'I use my computer for work every day.',
      },
      {
        nome: 'Airport',
        traducao: 'Aeroporto',
        dificuldade: 'Beginner',
        categoria: 'Travel',
        exemplo: 'We need to arrive at the airport early.',
      },
      {
        nome: 'Friend',
        traducao: 'Amigo(a)',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'He is my best friend from school.',
      },
      {
        nome: 'Family',
        traducao: 'Família',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'I love spending weekends with my family.',
      },
      {
        nome: 'House',
        traducao: 'Casa',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'They bought a new house near the beach.',
      },
      {
        nome: 'Food',
        traducao: 'Comida',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'The food at this restaurant is delicious.',
      },
      {
        nome: 'Coffee',
        traducao: 'Café',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'I start my morning with a cup of hot coffee.',
      },
      {
        nome: 'Passport',
        traducao: 'Passaporte',
        dificuldade: 'Beginner',
        categoria: 'Travel',
        exemplo: "Don't forget to pack your passport.",
      },
      {
        nome: 'Money',
        traducao: 'Dinheiro',
        dificuldade: 'Beginner',
        categoria: 'Business',
        exemplo: 'He works hard to earn money.',
      },
      {
        nome: 'Time',
        traducao: 'Tempo / Hora',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'What time does the movie start?',
      },
      {
        nome: 'School',
        traducao: 'Escola',
        dificuldade: 'Beginner',
        categoria: 'Academic',
        exemplo: 'Children go to school to learn new things.',
      },
      {
        nome: 'Work',
        traducao: 'Trabalho',
        dificuldade: 'Beginner',
        categoria: 'Business',
        exemplo: 'She goes to work by subway.',
      },
      {
        nome: 'City',
        traducao: 'Cidade',
        dificuldade: 'Beginner',
        categoria: 'Travel',
        exemplo: 'London is a beautiful historical city.',
      },
      {
        nome: 'Car',
        traducao: 'Carro',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'He drives his car to the supermarket.',
      },
      {
        nome: 'Music',
        traducao: 'Música',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'Listening to music helps me relax.',
      },
      {
        nome: 'Sun',
        traducao: 'Sol',
        dificuldade: 'Beginner',
        categoria: 'Daily Life',
        exemplo: 'The sun is shining brightly today.',
      },

      // === INTERMEDIATE ===
      {
        nome: 'Achievement',
        traducao: 'Conquista / Realização',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'Graduating from college was a great achievement.',
      },
      {
        nome: 'Challenge',
        traducao: 'Desafio',
        dificuldade: 'Intermediate',
        categoria: 'Academic',
        exemplo: 'Learning a new language is an exciting challenge.',
      },
      {
        nome: 'Environment',
        traducao: 'Meio Ambiente',
        dificuldade: 'Intermediate',
        categoria: 'Academic',
        exemplo: 'We must protect the environment for future generations.',
      },
      {
        nome: 'Improvement',
        traducao: 'Melhoria',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'There has been a significant improvement in your skills.',
      },
      {
        nome: 'Opportunity',
        traducao: 'Oportunidade',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'This job offer is a fantastic opportunity for your career.',
      },
      {
        nome: 'Schedule',
        traducao: 'Agenda / Cronograma',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: "Let's check the schedule before booking the meeting.",
      },
      {
        nome: 'Luggage',
        traducao: 'Bagagem',
        dificuldade: 'Intermediate',
        categoria: 'Travel',
        exemplo: 'Make sure to keep an eye on your luggage.',
      },
      {
        nome: 'Destination',
        traducao: 'Destino',
        dificuldade: 'Intermediate',
        categoria: 'Travel',
        exemplo: 'Paris is our final travel destination.',
      },
      {
        nome: 'Database',
        traducao: 'Banco de Dados',
        dificuldade: 'Intermediate',
        categoria: 'Tech',
        exemplo: 'The application stores user data in the database.',
      },
      {
        nome: 'Network',
        traducao: 'Rede / Rede de computadores',
        dificuldade: 'Intermediate',
        categoria: 'Tech',
        exemplo: 'The server is connected to a high-speed network.',
      },
      {
        nome: 'Feedback',
        traducao: 'Retorno / Avaliação',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'Constructive feedback helps employees grow.',
      },
      {
        nome: 'Deadline',
        traducao: 'Prazo / Prazo final',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'We must submit the project before the deadline.',
      },
      {
        nome: 'Knowledge',
        traducao: 'Conhecimento',
        dificuldade: 'Intermediate',
        categoria: 'Academic',
        exemplo: 'Knowledge is power in the modern world.',
      },
      {
        nome: 'Strategy',
        traducao: 'Estratégia',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'They developed a clear business strategy.',
      },
      {
        nome: 'Journey',
        traducao: 'Jornada / Viagem',
        dificuldade: 'Intermediate',
        categoria: 'Travel',
        exemplo: 'Life is a journey, not a destination.',
      },
      {
        nome: 'Behavior',
        traducao: 'Comportamento',
        dificuldade: 'Intermediate',
        categoria: 'Daily Life',
        exemplo: 'His polite behavior impressed everyone.',
      },
      {
        nome: 'Solution',
        traducao: 'Solução',
        dificuldade: 'Intermediate',
        categoria: 'Tech',
        exemplo: 'Our team found an innovative solution to the issue.',
      },
      {
        nome: 'Effort',
        traducao: 'Esforço',
        dificuldade: 'Intermediate',
        categoria: 'Academic',
        exemplo: 'Success requires time and continuous effort.',
      },
      {
        nome: 'Resilient',
        traducao: 'Resiliente',
        dificuldade: 'Intermediate',
        categoria: 'Academic',
        exemplo: 'She remained resilient despite facing many obstacles.',
      },
      {
        nome: 'Efficiency',
        traducao: 'Eficiência',
        dificuldade: 'Intermediate',
        categoria: 'Business',
        exemplo: 'New technology increases workplace efficiency.',
      },

      // === ADVANCED ===
      {
        nome: 'Ambiguity',
        traducao: 'Ambiguidade',
        dificuldade: 'Advanced',
        categoria: 'Academic',
        exemplo: 'Avoid ambiguity in legal documents.',
      },
      {
        nome: 'Benevolent',
        traducao: 'Benevolente / Bondoso',
        dificuldade: 'Advanced',
        categoria: 'Academic',
        exemplo: 'The king was known as a benevolent ruler.',
      },
      {
        nome: 'Comprehensive',
        traducao: 'Abrangente / Completo',
        dificuldade: 'Advanced',
        categoria: 'Academic',
        exemplo: 'The report provides a comprehensive overview.',
      },
      {
        nome: 'Discrepancy',
        traducao: 'Discrepância / Divergência',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'There is a discrepancy between the two financial statements.',
      },
      {
        nome: 'Exacerbate',
        traducao: 'Exacerbar / Piorar',
        dificuldade: 'Advanced',
        categoria: 'Academic',
        exemplo: 'Delaying the decision will only exacerbate the problem.',
      },
      {
        nome: 'Feasible',
        traducao: 'Viável / Exequível',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'It is feasible to complete the project within two months.',
      },
      {
        nome: 'Impeccable',
        traducao: 'Impecável',
        dificuldade: 'Advanced',
        categoria: 'Daily Life',
        exemplo: 'Her English pronunciation is impeccable.',
      },
      {
        nome: 'Lucrative',
        traducao: 'Lucrativo',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'Investing in tech stocks turned out to be very lucrative.',
      },
      {
        nome: 'Meticulous',
        traducao: 'Meticuloso / Detalhista',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'He is meticulous about keeping code organized.',
      },
      {
        nome: 'Nostalgia',
        traducao: 'Nostalgia / Saudade',
        dificuldade: 'Advanced',
        categoria: 'Daily Life',
        exemplo: 'Looking at old family photos filled her with nostalgia.',
      },
      {
        nome: 'Pragmatic',
        traducao: 'Pragmático / Prático',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'We need a pragmatic approach to solve this challenge.',
      },
      {
        nome: 'Redundant',
        traducao: 'Redundante / Desnecessário',
        dificuldade: 'Advanced',
        categoria: 'Tech',
        exemplo: 'Removing redundant code improves software performance.',
      },
      {
        nome: 'Serendipity',
        traducao: 'Serendipidade / Acaso afortunado',
        dificuldade: 'Advanced',
        categoria: 'Daily Life',
        exemplo: 'Finding my dream job was pure serendipity.',
      },
      {
        nome: 'Substantial',
        traducao: 'Substancial / Considerável',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'The company saw a substantial increase in revenue.',
      },
      {
        nome: 'Tenacious',
        traducao: 'Tenaz / Persistente',
        dificuldade: 'Advanced',
        categoria: 'Academic',
        exemplo: 'Her tenacious attitude helped her overcome adversity.',
      },
      {
        nome: 'Ubiquitous',
        traducao: 'Onipresente',
        dificuldade: 'Advanced',
        categoria: 'Tech',
        exemplo: 'Smartphones have become ubiquitous in daily life.',
      },
      {
        nome: 'Versatile',
        traducao: 'Versátil',
        dificuldade: 'Advanced',
        categoria: 'Tech',
        exemplo: 'TypeScript is a highly versatile programming language.',
      },
      {
        nome: 'Wicked',
        traducao: 'Perverso / Malvado',
        dificuldade: 'Advanced',
        categoria: 'Daily Life',
        exemplo: 'The fairytale featured a wicked witch.',
      },
      {
        nome: 'Yield',
        traducao: 'Produzir / Gerar / Render',
        dificuldade: 'Advanced',
        categoria: 'Business',
        exemplo: 'The investment will yield high returns next year.',
      },
      {
        nome: 'Zealous',
        traducao: 'Zeloso / Entusiasmado',
        dificuldade: 'Advanced',
        categoria: 'Academic',
        exemplo: 'He is a zealous advocate for environmental conservation.',
      },
    ];

    let insertedCount = 0;
    for (const item of wordList) {
      const existing = await this.wordRepository.findOneBy({ nome: item.nome });
      if (!existing) {
        const newWord = this.wordRepository.create(item);
        await this.wordRepository.save(newWord);
        insertedCount++;
      }
    }

    return {
      count: insertedCount,
      message: `Populado com sucesso ${insertedCount} novas palavras no acervo Minerva. Total de vocábulos cadastrados: ${await this.wordRepository.count()}`,
    };
  }
}
