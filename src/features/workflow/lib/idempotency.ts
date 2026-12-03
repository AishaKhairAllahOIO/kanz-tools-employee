/**
 * The `Idempotency-Key` for one settlement attempt.
 *
 * Derived from what is being settled rather than generated at random, on purpose.
 * The server stores the result under the key, so a deterministic key means:
 *
 *   - a double tap, or a retry after a dropped connection, replays the stored
 *     settlement instead of settling twice;
 *   - reopening the screen later and pressing the button again returns the recorded
 *     result — the only way to read a settlement back, since no `GET` exists.
 *
 * The cash flag is part of the key because the server hashes the whole body, and the
 * same key with a different body is a conflict. Attempting without the flag and then
 * with it are two different requests and so two different keys.
 */
export function settlementKey(
  orderItemId: string,
  conditionReportId: string,
  cashReceivedConfirmed: boolean,
): string {
  return `kanz-settle:${orderItemId}:${conditionReportId}:${cashReceivedConfirmed ? 'cash' : 'plain'}`
}
