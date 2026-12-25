/**
 * Task 14.1 — NotificationAdapter interface
 *
 * Each channel adapter implements this contract.  The service calls `send` with
 * a fully-resolved payload and treats the returned Promise as a one-shot
 * attempt.  Retry logic lives in NotificationService (task 14.6).
 */

export interface NotificationPayload {
  /** Destination address: email, phone, userId (for in-app/push). */
  to: string;
  /** Short summary – used as email subject or push title. */
  subject: string;
  /** Plain-text body or push body. */
  body: string;
  /** Optional structured data attached to the row. */
  data?: Record<string, unknown>;
}

export interface NotificationAdapter {
  /** Channel identifier – matches NotificationChannel enum values. */
  readonly channel: 'EMAIL' | 'SMS' | 'IN_APP' | 'PUSH';
  send(payload: NotificationPayload): Promise<void>;
}
