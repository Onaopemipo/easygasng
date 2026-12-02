import test from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { fixture } from "./helpers/service-fixture";
import { one } from "../apps/web/lib/db";
import { id } from "../apps/web/lib/auth";
import { openMessage } from "../apps/web/lib/channel-messaging";

const keyName = "EASYGAS_MESSAGE_ENCRYPTION_KEY";
function restoreKey(previous: string | undefined) {
  if (previous === undefined) delete process.env[keyName];
  else process.env[keyName] = previous;
}

test("SMSTORE-FAIL-CLOSED: missing/malformed storage key rolls back the complete invitation without a plaintext fallback", async () => {
  const previous = process.env[keyName];
  const f = await fixture();
  const email = `${id()}@example.test`;
  const input = { name: "Synthetic Storage QA", email, branchId: "lagos", access: { role: "driver", changes: [] } };
  try {
    const before = await one(f.db, "SELECT count(*)::int n FROM message_outbox");
    for (const value of [undefined, "", "not-a-valid-key", "f".repeat(63), "z".repeat(64)]) {
      restoreKey(value);
      await assert.rejects(f.call("owner", "staff.invite", input), /Secure messaging storage is not configured/);
      assert.equal(await one(f.db, "SELECT id FROM staff_invitations WHERE email=$1", [email]), undefined);
      assert.equal(await one(f.db, "SELECT id FROM users WHERE email=$1", [email]), undefined);
      assert.equal((await one(f.db, "SELECT count(*)::int n FROM message_outbox"))!.n, before!.n);
    }
    await assert.rejects(f.call("customer", "staff.invite", input), /permission/i);
  } finally { restoreKey(previous); await f.db.close?.(); }
});

test("SMSTORE-ENCRYPTED: configured invitation stores encrypted credentials and only queues mail without granting staff access", async () => {
  const previous = process.env[keyName];
  process.env[keyName] = randomBytes(32).toString("hex");
  const f = await fixture();
  const email = `${id()}@example.test`;
  try {
    const result = await f.call("owner", "staff.invite", { name: "Synthetic encrypted invitation", email, branchId: "lagos", access: { role: "driver", changes: [] } });
    const row = await one(f.db, "SELECT body,status,attempts FROM message_outbox WHERE recipient=$1", [email]);
    assert.match(row!.body, /^v1:[a-f0-9]{24}:[a-f0-9]{32}:[a-f0-9]+$/);
    const body = openMessage(row!.body);
    const temporaryPassword = body.match(/Temporary password: ([\w-]+)/)![1];
    const token = body.match(/#token=([a-f0-9]{64})/)![1];
    assert(!row!.body.includes(temporaryPassword) && !row!.body.includes(token));
    assert(!JSON.stringify(result).includes(temporaryPassword) && !JSON.stringify(result).includes(token));
    assert.equal(row!.status, "pending"); assert.equal(row!.attempts, 0);
    assert.equal(await one(f.db, "SELECT id FROM users WHERE email=$1", [email]), undefined);
    const invitation = await one(f.db, "SELECT accepted_at,requested_access FROM staff_invitations WHERE id=$1", [result.invitationId]);
    assert.equal(invitation!.accepted_at, null); assert.equal(invitation!.requested_access.role, "driver");
  } finally { restoreKey(previous); await f.db.close?.(); }
});

test("SMSTORE-RESEND: missing key cannot invalidate an existing invitation or cancel its queued email", async () => {
  const previous = process.env[keyName];
  process.env[keyName] = randomBytes(32).toString("hex");
  const f = await fixture();
  try {
    const result = await f.call("owner", "staff.invite", { name: "Synthetic resend storage QA", email: `${id()}@example.test`, branchId: "lagos" });
    const before = await one(f.db, "SELECT token_hash,temporary_password_hash,expires_at FROM staff_invitations WHERE id=$1", [result.invitationId]);
    const queueBefore = (await f.db.query("SELECT id,status,body FROM message_outbox ORDER BY id")).rows;
    delete process.env[keyName];
    await assert.rejects(f.call("owner", "staff.invitation.resend", { id: result.invitationId }), /Secure messaging storage is not configured/);
    assert.deepEqual(await one(f.db, "SELECT token_hash,temporary_password_hash,expires_at FROM staff_invitations WHERE id=$1", [result.invitationId]), before);
    assert.deepEqual((await f.db.query("SELECT id,status,body FROM message_outbox ORDER BY id")).rows, queueBefore);
  } finally { restoreKey(previous); await f.db.close?.(); }
});
