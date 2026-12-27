import { Module } from '@nestjs/common';
import { PrivateDocsController } from './private-docs.controller';
import { PrivateDocsService } from './private-docs.service';
// PrismaService (DatabaseModule) and AuditService (SecurityModule) are global
// singletons, so they resolve without explicit module imports here.

@Module({
  controllers: [PrivateDocsController],
  providers: [PrivateDocsService],
  exports: [PrivateDocsService],
})
export class PrivateDocsModule {}
