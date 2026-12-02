import { createHmac, timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { one, type SQL } from "./db";
import { id, AppError } from "./auth";
export function verifyTermiiSignature(
  raw: Uint8Array,
  signature: string,
  secret: string,
) {
  if (secret.length < 16 || !/^[a-fA-F0-9]{128}$/.test(signature)) return false;
  const expected = createHmac("sha512", secret).update(raw).digest();
  return timingSafeEqual(expected, Buffer.from(signature, "hex"));
}
const states: Record<string, string> = {
  delivered: "delivered",
  "message delivered to handset": "delivered",
  "message sent": "sent",
  "message failed": "failed",
  "dnd active on phone number": "failed",
  rejected: "failed",
  expired: "failed",
};
// No receipt body, phone number, message text or provider secrets are persisted in the audit.
export async function recordTermiiReceipt(tx: SQL, input: unknown) {
  const d = z
    .object({
      id: z.union([z.string().min(1).max(150), z.number().int().safe()]),
      message_id: z.union([
        z.string().min(1).max(150),
        z.number().int().safe(),
      ]),
      receiver: z.string().max(30),
      status: z.string().min(1).max(100),
      type: z.string().min(1).max(100).optional(),
      sent_at: z.string().max(100).optional(),
    })
    .passthrough()
    .parse(input);
  const status = states[d.status.trim().toLowerCase()];
  if (!status) throw new AppError(400, "Unsupported delivery status.");
  const row = await one(
    tx,
    "SELECT id,recipient,delivery_status FROM message_outbox WHERE channel='sms' AND provider_message_id=$1",
    [String(d.message_id)],
  );
  // The signature authenticates the account; match both original message and recipient before accepting evidence.
  const phone = d.receiver.replace(/^\+/, "");
  if (!row || row.recipient.replace(/^\+/, "") !== phone)
    return { received: true, matched: false };
  const event = String(d.id) + ":" + status;
  const inserted = await tx.query(
    "INSERT INTO channel_receipts(id,channel,provider_event_id,provider_message_id,status) VALUES($1,'sms',$2,$3,$4) ON CONFLICT(channel,provider_event_id) DO NOTHING RETURNING id",
    [id(), event, String(d.message_id), status],
  );
  if (!inserted.rows.length)
    return { received: true, matched: true, replayed: true };
  await tx.query(
    "UPDATE message_outbox SET delivery_status=$2 WHERE id=$1 AND (delivery_status IS NULL OR delivery_status IN ('accepted','sent','review_required','retry_scheduled') OR (delivery_status='failed' AND $2='delivered'))",
    [row.id, status],
  );
  return { received: true, matched: true };
}
