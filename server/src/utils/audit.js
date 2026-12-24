/**
 * Records a sensitive action. Pass the transaction client that performs the
 * action so the change and its audit entry are committed (or lost) together.
 */
export function recordAudit(tx, { actorId, action, targetType, targetId, metadata }) {
  return tx.auditLog.create({ data: { actorId, action, targetType, targetId, metadata } });
}
