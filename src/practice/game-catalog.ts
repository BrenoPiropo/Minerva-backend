// Original A1 exercises. Stable IDs are scoped to their activity.
export const sentences = [
 ['sb-01','Eu estudo inglês todos os dias.','I study English every day.','Every day I study English.'],
 ['sb-02','Ela gosta de maçãs.','She likes apples.'],
 ['sb-03','Nós vamos à escola de ônibus.','We go to school by bus.'],
 ['sb-04','Meu irmão é professor.','My brother is a teacher.'],
 ['sb-05','Eles estão em casa agora.','They are at home now.','Now they are at home.'],
 ['sb-06','Eu quero uma xícara de chá.','I want a cup of tea.'],
 ['sb-07','Você tem um livro novo.','You have a new book.'],
 ['sb-08','O gato está debaixo da mesa.','The cat is under the table.'],
 ['sb-09','Nós almoçamos ao meio-dia.','We have lunch at noon.','At noon we have lunch.'],
 ['sb-10','Ele pode tocar violão.','He can play the guitar.'],
] as const;
export const gaps = [
 ['fg-01','She ___ a doctor.','is',['am','are','be'],'Com she, usamos is no presente do verbo to be.'],
 ['fg-02','I ___ coffee every morning.','drink',['drinks','drinking','am drink'],'Com I, o verbo no presente simples fica na forma base.'],
 ['fg-03','They ___ at home today.','are',['is','am','be'],'They exige are no presente do verbo to be.'],
 ['fg-04','He ___ two sisters.','has',['have','having','is have'],'Has é a forma de have para he, she e it.'],
 ['fg-05','There ___ three books on the desk.','are',['is','am','be'],'Usamos there are para indicar existência no plural.'],
 ['fg-06','This is ___ apple.','an',['a','two','many'],'An antecede um substantivo singular iniciado por som de vogal.'],
 ['fg-07','We ___ like cold weather.','do not',['does not','is not','are not'],'A negativa do presente simples com we usa do not + verbo base.'],
 ['fg-08','My mother ___ to work by bus.','goes',['go','going','is go'],'Com terceira pessoa singular, go recebe -es.'],
 ['fg-09','Can you ___ English?','speak',['speaks','speaking','to speak'],'Após o modal can, usamos o verbo na forma base.'],
 ['fg-10','The keys are ___ the bag. (dentro da bolsa)','in',['at','from','to'],'In expressa que as chaves estão dentro da bolsa.'],
] as const;
export const listening = [
 ['lc-01','Good morning, how are you?',['Good evening, how are you?','Good morning, where are you?'],'Bom dia, como você está?'],
 ['lc-02','I have a blue bag.',['I have a black bag.','I have a blue bike.'],'Eu tenho uma bolsa azul.'],
 ['lc-03','She lives near the park.',['She lives near the bank.','He lives near the park.'],'Ela mora perto do parque.'],
 ['lc-04','We are going to the store.',['We are going to the school.','They are going to the store.'],'Nós estamos indo à loja.'],
 ['lc-05','Please close the door.',['Please open the door.','Please close the window.'],'Por favor, feche a porta.'],
 ['lc-06','The train leaves at nine.',['The train leaves at five.','The bus leaves at nine.'],'O trem parte às nove.'],
 ['lc-07','My sister likes music.',['My brother likes music.','My sister likes movies.'],'Minha irmã gosta de música.'],
 ['lc-08','There is water in the glass.',['There is milk in the glass.','There is water in the bottle.'],'Há água no copo.'],
 ['lc-09','I need a new phone.',['I need a new book.','I have a new phone.'],'Eu preciso de um telefone novo.'],
 ['lc-10','See you tomorrow!',['See you tonight!','See you on Monday!'],'Até amanhã!'],
] as const;
export const pairs = [
 ['mm-01','house','casa'], ['mm-02','book','livro'], ['mm-03','water','água'],
 ['mm-04','chair','cadeira'], ['mm-05','window','janela'], ['mm-06','school','escola'],
 ['mm-07','bread','pão'], ['mm-08','garden','jardim'], ['mm-09','moon','lua'], ['mm-10','shoe','sapato'],
] as const;
// English Rush has its own distinct questions; one occurrence per round.
export const rush = [
 ['er-01','Qual é a tradução de "morning"?','manhã',['noite','tarde','semana'],'Morning significa manhã.'],
 ['er-02','Choose the plural of "child".','children',['childs','childes','child'],'Children é o plural irregular de child.'],
 ['er-03','I ___ happy today.','am',['is','are','be'],'Com I, usamos am.'],
 ['er-04','Qual é a tradução de "always"?','sempre',['nunca','às vezes','amanhã'],'Always significa sempre.'],
 ['er-05','She ___ a red car.','has',['have','having','are'],'She exige has no presente.'],
 ['er-06','What is the opposite of hot?','cold',['warm','high','fast'],'Cold significa frio, o oposto de hot.'],
 ['er-07','We ___ students.','are',['is','am','be'],'We exige are.'],
 ['er-08','Qual é a tradução de "behind"?','atrás de',['em frente de','sobre','dentro de'],'Behind significa atrás de.'],
 ['er-09','He can ___ a bike.','ride',['rides','riding','to ride'],'Depois de can, usamos ride na forma base.'],
 ['er-10','Choose the greeting.','Hello',['Goodbye','Never','Yesterday'],'Hello é uma saudação.'],
] as const;
