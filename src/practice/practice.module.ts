import { Body, Controller, Module, Param, ParseUUIDPipe, Post } from '@nestjs/common';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, ValidateIf } from 'class-validator';
import { DesafioModule } from '../desafio/desafio.module';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';
import { activities, Activity, Action } from './round';
import { PracticeService } from './practice.service';
class StartDto {
  @IsIn(activities) activity: Activity;
  @IsOptional() @IsIn(['Beginner', 'Intermediate', 'Advanced']) difficulty?: string;
  @ValidateIf((_,value)=>value!==undefined) @IsBoolean() untimed?: unknown;
}
class ActionDto {
  @IsInt() @Min(0) seq: unknown;
  @IsIn(['answer', 'guess', 'skip', 'cancel', 'flip', 'flipPair', 'finish']) action: Action;
  @ValidateIf((_,value)=>value!==undefined) @IsString() @MaxLength(512) value?: unknown;
}
@Controller('practice/rounds')
export class PracticeController {
  constructor(private readonly service: PracticeService) {}
  @Post() start(@CurrentUser() user: Usuario, @Body() dto: StartDto) {
    return this.service.start(user.id_usuario, dto.activity, dto.difficulty, dto.untimed as boolean | undefined);
  }
  @Post(':id/actions') action(@CurrentUser() user: Usuario, @Param('id', ParseUUIDPipe) id: string, @Body() dto: ActionDto) {
    return this.service.action(user.id_usuario, id, dto.seq as number, dto.action, dto.value as string | undefined);
  }
}
@Module({ imports: [DesafioModule], controllers: [PracticeController], providers: [PracticeService] })
export class PracticeModule {}
