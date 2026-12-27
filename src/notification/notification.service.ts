import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { dayKey } from '../gamification/rules';
import { Usuario } from '../entities/usuario.entity';

@Injectable()
export class NotificationService {
  private readonly logger = new Logger(NotificationService.name);

  constructor(
    @InjectRepository(Usuario)
    private usuarioRepository: Repository<Usuario>,
  ) {}

  /**
   * Envia uma notificação Push via servidor do Expo.
   */
  async sendExpoPushNotification(targetToken: string, title: string, body: string, data: object = {}) {
    if (!targetToken || !targetToken.startsWith('ExponentPushToken')) {
      this.logger.warn('Invalid or missing Expo push token');
      return { success: false, reason: 'Invalid token' };
    }

    try {
      const response = await fetch('https://exp.host/--/api/v2/push/send', {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Accept-encoding': 'gzip, deflate',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          to: targetToken,
          sound: 'default',
          title,
          body,
          data,
        }),
      });

      const resData = await response.json();
      this.logger.log('Expo push request completed');
      return { success: true, result: resData };
    } catch (error) {
      this.logger.error(`Falha ao enviar Push Notification Expo: ${error.message}`);
      return { success: false, error: error.message };
    }
  }

  /**
   * Notifica usuários em risco de perder a Ofensiva (Streak) do dia.
   */
  async notificarOfensivasEmRisco() {
    const ontem = dayKey(new Date(Date.now()-86400000));


    const usuarios = await this.usuarioRepository.createQueryBuilder('u')
      .where('u.push_token IS NOT NULL')
      .andWhere('u.ultima_atividade = :ontem', { ontem })
      .andWhere('u.ofensiva_atual > 0')
      .getMany();

    let disparados = 0;
    for (const usuario of usuarios) {
      if (usuario.push_token) {
        await this.sendExpoPushNotification(
          usuario.push_token,
          '🔥 Não perca sua Ofensiva!',
          `Você tem uma ofensiva de ${usuario.ofensiva_atual} dias no Minerva! Pratique 5 minutos hoje para não zerar!`,
          { screen: 'Categories' },
        );
        disparados++;
      }
    }

    return { usuariosNotificados: disparados };
  }
}
