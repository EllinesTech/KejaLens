import { Module } from '@nestjs/common';
import { ConversationService } from './conversation.service';
import { MessageService } from './message.service';
import { EllineaAiService } from './ellinea-ai.service';
import { WhatsappService } from './whatsapp.service';
import { ConversationController } from './conversation.controller';
import { MessageController } from './message.controller';
import { WhatsappWebhookController } from './whatsapp-webhook.controller';
import { EllineaController } from './ellinea.controller';

// PrismaService (DatabaseModule), NotificationService (NotificationsModule),
// MailService (SecurityModule), SessionGuard, RolesGuard, RateLimitGuard
// are all @Global and resolve without being imported here.
@Module({
  providers: [ConversationService, MessageService, EllineaAiService, WhatsappService],
  controllers: [
    ConversationController,
    MessageController,
    WhatsappWebhookController,
    EllineaController,
  ],
  exports: [ConversationService, MessageService],
})
export class CommunicationModule {}
