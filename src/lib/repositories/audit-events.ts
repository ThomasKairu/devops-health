import 'server-only';
import { query } from '@/lib/db/client';

export async function writeAuditEvent(input: {
  ownerId: string;
  actorId: string | null;
  entityType: string;
  entityId: string;
  action: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await query(
    `INSERT INTO audit_events (owner_id, actor_id, entity_type, entity_id, action, metadata)
     VALUES ($1, $2, $3, $4, $5, $6::jsonb)`,
    [input.ownerId, input.actorId, input.entityType, input.entityId, input.action, JSON.stringify(input.metadata ?? {})]
  );
}
