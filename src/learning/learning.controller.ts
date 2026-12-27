import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Usuario } from '../entities/usuario.entity';
import { LearningService } from './learning.service';
import { AnswerLessonDto } from './learning.dto';
@Controller('learning')
export class LearningController {
  constructor(private readonly service: LearningService) {}
  @Get('review') review(@CurrentUser() user:Usuario){return this.service.review(user.id_usuario);}
  @Post('review/answer') reviewAnswer(@CurrentUser() user:Usuario,@Body() dto:AnswerLessonDto){return this.service.reviewAnswer(user.id_usuario,dto);}
  @Get('catalog') catalog(@CurrentUser() user: Usuario) {
    return this.service.catalog(user.id_usuario);
  }
  @Get('lessons/:id') detail(
    @CurrentUser() user: Usuario,
    @Param('id') id: string,
  ) {
    return this.service.detail(user.id_usuario, id);
  }
  @Post('lessons/:id/answer') answer(
    @CurrentUser() user: Usuario,
    @Param('id') id: string,
    @Body() dto: AnswerLessonDto,
  ) {
    return this.service.answer(user.id_usuario, id, dto);
  }
}
