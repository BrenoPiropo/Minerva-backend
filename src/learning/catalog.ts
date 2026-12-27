export const CATALOG_VERSION = 'a1-v1';
export type Skill = 'vocabulary' | 'grammar' | 'reading';
export type Difficulty = 'intro' | 'practice';
type QuestionSeed = [
  string,
  [string, string, string],
  0 | 1 | 2,
  string,
  string,
];
export type Question = {
  id: string;
  prompt: string;
  options: string[];
  correct: number;
  explanation: string;
  audio: string;
};
export type Lesson = {
  id: string;
  title: string;
  description: string;
  skill: Skill;
  difficulty: Difficulty;
  questions: Question[];
};
export type Unit = {
  id: string;
  title: string;
  category: string;
  lessons: Lesson[];
};
const lesson = (
  id: string,
  title: string,
  description: string,
  skill: Skill,
  difficulty: Difficulty,
  seeds: QuestionSeed[],
): Lesson => ({
  id,
  title,
  description,
  skill,
  difficulty,
  questions: seeds.map(([prompt, options, correct, explanation, audio], i) => ({
    id: id + '-q' + String(i + 1).padStart(2, '0'),
    prompt,
    options,
    correct,
    explanation,
    audio,
  })),
});
// Published IDs and answer order are immutable within a1-v1.
export const UNITS: Unit[] = [
  {
    id: 'a1-u01',
    title: 'Primeiros encontros',
    category: 'Comunicação',
    lessons: [
      lesson(
        'a1-u01-l01',
        'Olá e até logo',
        'Cumprimente e se despeça.',
        'vocabulary',
        'intro',
        [
          [
            'Como dizer "Olá"?',
            ['Hello', 'Sorry', 'Goodbye'],
            0,
            'Hello é um cumprimento; goodbye é uma despedida.',
            'Hello!',
          ],
          [
            'Qual expressão significa "Bom dia"?',
            ['Good night', 'Good morning', 'Good evening'],
            1,
            'Good morning é usado pela manhã.',
            'Good morning!',
          ],
          [
            'Como agradecer?',
            ['Please', 'Excuse me', 'Thank you'],
            2,
            'Thank you significa obrigado ou obrigada.',
            'Thank you!',
          ],
          [
            'Como se despedir informalmente?',
            ['See you later', 'Good morning', 'Welcome'],
            0,
            'See you later significa até mais.',
            'See you later!',
          ],
        ],
      ),
      lesson(
        'a1-u01-l02',
        'Meu nome é…',
        'Apresente-se e use o verbo to be.',
        'grammar',
        'intro',
        [
          [
            'Complete: I ___ Ana.',
            ['is', 'am', 'are'],
            1,
            'Com I, usamos am: I am Ana.',
            'I am Ana.',
          ],
          [
            'Complete: My name ___ Leo.',
            ['are', 'am', 'is'],
            2,
            'My name é singular; usamos is.',
            'My name is Leo.',
          ],
          [
            'Complete: You ___ my friend.',
            ['are', 'is', 'am'],
            0,
            'Com you, usamos are.',
            'You are my friend.',
          ],
          [
            'Qual pergunta pede o nome?',
            ['How old are you?', 'What is your name?', 'Where is your bag?'],
            1,
            'What is your name? significa qual é o seu nome?',
            'What is your name?',
          ],
        ],
      ),
      lesson(
        'a1-u01-l03',
        'Pequenas conversas',
        'Compreenda apresentações curtas.',
        'reading',
        'practice',
        [
          [
            'Leia: "Hi, I am Mia." Quem está falando?',
            ['Leo', 'Mia', 'A teacher'],
            1,
            'I am Mia identifica quem fala.',
            'Hi, I am Mia.',
          ],
          [
            'Leia: "I am fine, thanks." Como a pessoa está?',
            ['Atrasada', 'Com fome', 'Bem'],
            2,
            'Fine significa bem neste contexto.',
            'I am fine, thanks.',
          ],
          [
            'Qual resposta combina com "Nice to meet you"?',
            ['Nice to meet you, too.', 'It is red.', 'I have two bags.'],
            0,
            'Too significa também. É uma resposta natural a uma apresentação.',
            'Nice to meet you, too.',
          ],
          [
            'Leia: "I am from Brazil." De onde a pessoa é?',
            ['Canadá', 'Brasil', 'Austrália'],
            1,
            'From indica origem.',
            'I am from Brazil.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'a1-u02',
    title: 'Pessoas e objetos',
    category: 'Vida cotidiana',
    lessons: [
      lesson(
        'a1-u02-l01',
        'Família e amigos',
        'Aprenda palavras para pessoas próximas.',
        'vocabulary',
        'intro',
        [
          [
            'Como dizer "mãe"?',
            ['Mother', 'Brother', 'Sister'],
            0,
            'Mother significa mãe.',
            'My mother.',
          ],
          [
            'Qual palavra significa "irmão"?',
            ['Father', 'Brother', 'Friend'],
            1,
            'Brother significa irmão.',
            'My brother.',
          ],
          [
            'Como dizer "amigo" ou "amiga"?',
            ['Family', 'Father', 'Friend'],
            2,
            'Friend pode indicar amigo ou amiga.',
            'My friend.',
          ],
          [
            'Leia: "This is my sister." Quem é a pessoa?',
            ['Minha irmã', 'Minha mãe', 'Meu pai'],
            0,
            'Sister significa irmã.',
            'This is my sister.',
          ],
        ],
      ),
      lesson(
        'a1-u02-l02',
        'Um objeto, vários objetos',
        'Use a, an e plurais regulares.',
        'grammar',
        'intro',
        [
          [
            'Complete: ___ apple.',
            ['A', 'An', 'Are'],
            1,
            'An vem antes de som de vogal, como apple.',
            'An apple.',
          ],
          [
            'Complete: ___ book.',
            ['Are', 'An', 'A'],
            2,
            'A vem antes do som consonantal de book.',
            'A book.',
          ],
          [
            'Qual é o plural regular de book?',
            ['Books', 'Bookes', 'Book'],
            0,
            'Acrescentamos -s: books.',
            'Two books.',
          ],
          [
            'Complete: Two ___.',
            ['pen', 'pens', 'penes'],
            1,
            'Dois objetos pedem plural: two pens.',
            'Two pens.',
          ],
        ],
      ),
      lesson(
        'a1-u02-l03',
        'Em casa',
        'Reconheça objetos em frases simples.',
        'reading',
        'practice',
        [
          [
            'Leia: "The key is on the table." Onde está a chave?',
            ['Na cama', 'Na mesa', 'Na bolsa'],
            1,
            'On the table significa sobre a mesa.',
            'The key is on the table.',
          ],
          [
            'Leia: "I have a chair." O que a pessoa tem?',
            ['Uma janela', 'Uma mesa', 'Uma cadeira'],
            2,
            'Chair significa cadeira.',
            'I have a chair.',
          ],
          [
            'Qual frase significa "A porta está aberta"?',
            ['The door is open.', 'The door is closed.', 'The window is open.'],
            0,
            'Door é porta e open significa aberta.',
            'The door is open.',
          ],
          [
            'Leia: "There are two cups." Quantas xícaras há?',
            ['Uma', 'Duas', 'Três'],
            1,
            'Two significa dois ou duas.',
            'There are two cups.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'a1-u03',
    title: 'Minha rotina',
    category: 'Rotina',
    lessons: [
      lesson(
        'a1-u03-l01',
        'Horas e atividades',
        'Fale sobre atividades do dia.',
        'vocabulary',
        'intro',
        [
          [
            'Como dizer "café da manhã"?',
            ['Breakfast', 'Dinner', 'Lunch'],
            0,
            'Breakfast é café da manhã.',
            'I have breakfast.',
          ],
          [
            'Qual verbo significa "estudar"?',
            ['Sleep', 'Study', 'Eat'],
            1,
            'Study significa estudar.',
            'I study English.',
          ],
          [
            'Qual expressão significa "acordar"?',
            ['Go home', 'Go to bed', 'Wake up'],
            2,
            'Wake up significa acordar.',
            'I wake up early.',
          ],
          [
            'Leia: "It is seven o’clock." Que horas são?',
            ['Sete horas', 'Seis horas', 'Oito horas'],
            0,
            'Seven é sete; o’clock indica hora cheia.',
            'It is seven o’clock.',
          ],
        ],
      ),
      lesson(
        'a1-u03-l02',
        'Presente simples',
        'Descreva hábitos com I, you, he e she.',
        'grammar',
        'practice',
        [
          [
            'Complete: I ___ English.',
            ['studies', 'study', 'studying'],
            1,
            'Com I, usamos a forma base study.',
            'I study English.',
          ],
          [
            'Complete: She ___ water.',
            ['drink', 'drinking', 'drinks'],
            2,
            'Com she, drinks recebe -s.',
            'She drinks water.',
          ],
          [
            'Complete: He ___ at school.',
            ['works', 'work', 'working'],
            0,
            'Com he, works recebe -s.',
            'He works at school.',
          ],
          [
            'Complete: We ___ lunch at noon.',
            ['has', 'have', 'having'],
            1,
            'Com we, usamos have.',
            'We have lunch at noon.',
          ],
        ],
      ),
      lesson(
        'a1-u03-l03',
        'Um dia comum',
        'Leia uma rotina curta.',
        'reading',
        'practice',
        [
          [
            'Leia: "I get up at six." Quando a pessoa levanta?',
            ['Às sete', 'Às seis', 'Às nove'],
            1,
            'At six indica às seis.',
            'I get up at six.',
          ],
          [
            'Leia: "She walks to school." Como ela vai à escola?',
            ['De trem', 'De carro', 'A pé'],
            2,
            'Walks significa caminha.',
            'She walks to school.',
          ],
          [
            'Leia: "We eat lunch at noon." Quando almoçam?',
            ['Ao meio-dia', 'À meia-noite', 'À noite'],
            0,
            'Noon significa meio-dia.',
            'We eat lunch at noon.',
          ],
          [
            'Leia: "He reads before bed." O que ele faz antes de dormir?',
            ['Corre', 'Lê', 'Cozinha'],
            1,
            'Reads significa lê; before bed, antes de dormir.',
            'He reads before bed.',
          ],
        ],
      ),
    ],
  },
  {
    id: 'a1-u04',
    title: 'Pelo mundo',
    category: 'Viagem e serviços',
    lessons: [
      lesson(
        'a1-u04-l01',
        'Na cidade',
        'Identifique lugares e objetos úteis.',
        'vocabulary',
        'intro',
        [
          [
            'Como dizer "estação de trem"?',
            ['Train station', 'Bus ticket', 'Hotel room'],
            0,
            'Train station significa estação de trem.',
            'The train station.',
          ],
          [
            'Qual palavra significa "bilhete" ou "passagem"?',
            ['Map', 'Ticket', 'Door'],
            1,
            'Ticket pode significar bilhete ou passagem.',
            'One ticket, please.',
          ],
          [
            'Como dizer "aeroporto"?',
            ['Street', 'Museum', 'Airport'],
            2,
            'Airport significa aeroporto.',
            'At the airport.',
          ],
          [
            'Qual palavra significa "mapa"?',
            ['Map', 'Menu', 'Market'],
            0,
            'Map significa mapa.',
            'A map of the city.',
          ],
        ],
      ),
      lesson(
        'a1-u04-l02',
        'Pedidos educados',
        'Faça perguntas e pedidos simples.',
        'grammar',
        'practice',
        [
          [
            'Complete: ___ I have some water, please?',
            ['Is', 'Can', 'Am'],
            1,
            'Can I have…? é uma forma comum de pedir algo.',
            'Can I have some water, please?',
          ],
          [
            'Qual frase pergunta o preço?',
            ['Where is the bus?', 'What is your name?', 'How much is it?'],
            2,
            'How much is it? significa quanto custa?',
            'How much is it?',
          ],
          [
            'Qual frase pede ajuda?',
            ['Can you help me?', 'I am at home.', 'It is a book.'],
            0,
            'Can you help me? significa você pode me ajudar?',
            'Can you help me?',
          ],
          [
            'Complete: I ___ like a coffee, please.',
            ['am', 'would', 'are'],
            1,
            'I would like é uma forma educada de pedir.',
            'I would like a coffee, please.',
          ],
        ],
      ),
      lesson(
        'a1-u04-l03',
        'Chegar ao destino',
        'Entenda instruções e avisos simples.',
        'reading',
        'practice',
        [
          [
            'Leia: "Turn left at the bank." Para onde virar?',
            ['À direita', 'À esquerda', 'Para trás'],
            1,
            'Turn left significa virar à esquerda.',
            'Turn left at the bank.',
          ],
          [
            'Leia: "The museum is next to the hotel." Onde fica o museu?',
            ['Longe do hotel', 'Dentro do hotel', 'Ao lado do hotel'],
            2,
            'Next to indica ao lado de.',
            'The museum is next to the hotel.',
          ],
          [
            'Leia: "The bus leaves at nine." Quando sai o ônibus?',
            ['Às nove', 'Às dez', 'Às oito'],
            0,
            'Leaves significa parte; at nine, às nove.',
            'The bus leaves at nine.',
          ],
          [
            'Leia: "Please wait here." O que deve fazer?',
            ['Ir embora', 'Esperar aqui', 'Entrar'],
            1,
            'Wait here significa espere aqui.',
            'Please wait here.',
          ],
        ],
      ),
    ],
  },
];
export const LESSONS = UNITS.flatMap((unit) => unit.lessons);
export const publicQuestion = ({ id, prompt, options }: Question) => ({
  id,
  prompt,
  options,
});
