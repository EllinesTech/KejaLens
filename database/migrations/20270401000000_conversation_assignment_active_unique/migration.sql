-- Partial unique index: at most one active (unassignedAt IS NULL) assignment
-- per conversation.  Prisma cannot express partial unique indexes in
-- schema.prisma, so this migration is hand-written following the repo
-- convention (see 20270301000000_add_communication_system).
-- The constraint is referenced in ConversationService.assignConversation,
-- which catches P2002 on this index as the concurrent-retry idempotency path.

CREATE UNIQUE INDEX "conversation_assignment_active_unique"
  ON "ConversationAssignment"("conversationId")
  WHERE "unassignedAt" IS NULL;
