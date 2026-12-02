import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { fixture } from "./helpers/order-tracking-fixture";
import { id } from "../apps/web/lib/auth";
import { one, localSchemaRevision } from "../apps/web/lib/db";
import {
  sealMessage,
  providerAdapters,
} from "../apps/web/lib/channel-messaging";
import {
  recordTermiiReceipt,
  verifyTermiiSignature,
} from "../apps/web/lib/termii-receipts";
import { POST } from "../apps/web/app/api/messaging/termii/route";
test("LOCAL02-MESSAGING: signed SMS delivery receipts match recipient, deduplicate and never downgrade confirmed delivery", async () => {
  const f = await fixture();
  const previous = process.env.EASYGAS_MESSAGE_ENCRYPTION_KEY;
  process.env.EASYGAS_MESSAGE_ENCRYPTION_KEY = "c".repeat(64);
  try {
    const mid = id();
    await f.db.query(
      "INSERT INTO message_outbox(id,user_id,channel,recipient,subject,body,dedupe_key,purpose,status,provider_message_id,delivery_status) VALUES($1,$2,'sms','+2348021111118','EasyGas',$3,$1,'transactional','sent','fixture-sms001','accepted')",
      [
        mid,
        f.actors.customer.id,
        sealMessage("Synthetic private account update"),
      ],
    );
    const event = {
      id: "receipt001",
      message_id: "fixture-sms001",
      receiver: "2348021111118",
      status: "Delivered",
    };
    const raw = Buffer.from(JSON.stringify(event)),
      secret = "fixture-only-secret-123";
    const signature = createHmac("sha512", secret).update(raw).digest("hex");
    assert(verifyTermiiSignature(raw, signature, secret));
    assert(
      !verifyTermiiSignature(
        Buffer.concat([raw, Buffer.from(" ")]),
        signature,
        secret,
      ),
    );
    assert(!verifyTermiiSignature(raw, "bad", secret));
    assert.equal(
      (await f.db.transaction((tx) => recordTermiiReceipt(tx, event))).matched,
      true,
    );
    assert.equal(
      (await f.db.transaction((tx) => recordTermiiReceipt(tx, event))).replayed,
      true,
    );
    await f.db.transaction((tx) =>
      recordTermiiReceipt(tx, {
        ...event,
        id: "receipt002",
        status: "Message Sent",
      }),
    );
    assert.equal(
      (await one(
        f.db,
        "SELECT delivery_status FROM message_outbox WHERE id=$1",
        [mid],
      ))!.delivery_status,
      "delivered",
    );
    assert.equal(
      (
        await f.db.transaction((tx) =>
          recordTermiiReceipt(tx, {
            ...event,
            id: "receipt003",
            receiver: "2348031111111",
          }),
        )
      ).matched,
      false,
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM channel_receipts"))!.n),
      2,
    );
  } finally {
    if (previous === undefined)
      delete process.env.EASYGAS_MESSAGE_ENCRYPTION_KEY;
    else process.env.EASYGAS_MESSAGE_ENCRYPTION_KEY = previous;
    await f.db.close?.();
  }
});
test("LOCAL02-SMS-HTTP: signature and bounded JSON precede database access; valid receipt is handled through the real HTTP route", async () => {
  const f = await fixture();
  const g = globalThis as any;
  const prior = {
    db: g.easygasDb,
    version: g.easygasLocalVersion,
    secret: process.env.TERMII_WEBHOOK_SECRET,
    jobs: process.env.EASYGAS_BACKGROUND_JOBS,
  };
  g.easygasDb = Promise.resolve(f.db);
  g.easygasLocalVersion = localSchemaRevision;
  process.env.TERMII_WEBHOOK_SECRET = "fixture-only-secret-123";
  process.env.EASYGAS_BACKGROUND_JOBS = "false";
  try {
    const body = JSON.stringify({
      id: "http001",
      message_id: "not-a-local-message",
      receiver: "2348021111118",
      status: "Delivered",
    });
    const req = (raw: string, sig: string) =>
      new NextRequest("http://localhost/api/messaging/termii", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          "x-termii-signature": sig,
        },
        body: raw,
      });
    assert.equal((await POST(req(body, "0".repeat(128)))).status, 403);
    assert.equal(
      (await POST(req(" ".repeat(256001), "0".repeat(128)))).status,
      413,
    );
    const sig = createHmac("sha512", process.env.TERMII_WEBHOOK_SECRET)
      .update(body)
      .digest("hex");
    const r = await POST(req(body, sig));
    assert.equal(r.status, 200);
    assert.deepEqual(await r.json(), { received: true, matched: false });
  } finally {
    g.easygasDb = prior.db;
    g.easygasLocalVersion = prior.version;
    for (const [k, v] of Object.entries({
      TERMII_WEBHOOK_SECRET: prior.secret,
      EASYGAS_BACKGROUND_JOBS: prior.jobs,
    })) {
      if (v === undefined) delete process.env[k];
      else process.env[k] = v;
    }
    await f.db.close?.();
  }
});
test("LOCAL02-OTP: WhatsApp authentication sends only the original code in both approved body and copy-code button; other notices retain their text", async () => {
  let calls = 0;
  let sent: any;
  const env = {
    EASYGAS_WHATSAPP_ENABLED: "true",
    META_GRAPH_VERSION: "v23.0",
    META_PHONE_NUMBER_ID: "12345",
    META_ACCESS_TOKEN: "fixture-token-".repeat(3),
    META_OTP_TEMPLATE: "fixture_auth",
  };
  const a = providerAdapters(env, (async (_url: any, init: any) => {
    calls++;
    sent = JSON.parse(init.body);
    return Response.json({ messages: [{ id: "fixture-whatsapp001" }] });
  }) as any).whatsapp!;
  const m = {
    id: id(),
    recipient: "+2348021111118",
    purpose: "otp" as const,
    body: "123456",
    template: "fixture_auth",
  };
  await a.send(m);
  assert.deepEqual(sent.template.components, [
    { type: "body", parameters: [{ type: "text", text: "123456" }] },
    {
      type: "button",
      sub_type: "url",
      index: "0",
      parameters: [{ type: "text", text: "123456" }],
    },
  ]);
  await assert.rejects(() => a.send({ ...m, body: "Your code is 123456" }));
  await assert.rejects(() => a.send({ ...m, template: "unapproved_auth" }));
  assert.equal(calls, 1);
  await a.send({
    ...m,
    purpose: "transactional",
    template: "fixture_update",
    body: "A private account update",
  });
  assert.equal(sent.template.components.length, 1);
  assert.equal(
    sent.template.components[0].parameters[0].text,
    "A private account update",
  );
});

test("LOCAL02-OPTOUT: signed WhatsApp STOP is applied once; replay cannot revoke a fresh opt-in or a subsequently created account", async () => {
  const f = await fixture();
  const g = globalThis as any;
  const prior = {
    db: g.easygasDb,
    version: g.easygasLocalVersion,
    secret: process.env.META_APP_SECRET,
  };
  g.easygasDb = Promise.resolve(f.db);
  g.easygasLocalVersion = localSchemaRevision;
  process.env.META_APP_SECRET = "fixture-meta-secret";
  const { POST: metaPost } = await import(
    "../apps/web/app/api/messaging/meta/route"
  );
  const receive = async (messageId: string, from = "2348021111118") => {
    const body = JSON.stringify({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                messages: [
                  {
                    id: messageId,
                    type: "text",
                    from,
                    text: { body: " STOP " },
                  },
                ],
              },
            },
          ],
        },
      ],
    });
    return metaPost(
      new NextRequest("http://localhost/api/messaging/meta", {
        method: "POST",
        headers: {
          "x-hub-signature-256":
            "sha256=" +
            createHmac("sha256", process.env.META_APP_SECRET!)
              .update(body)
              .digest("hex"),
        },
        body,
      }),
    );
  };
  try {
    const uid = f.actors.customer.id;
    await f.db.query(
      "UPDATE users SET contact_phone='+2348021111118' WHERE id=$1",
      [uid],
    );
    await f.db.query("UPDATE users SET phone_verified_at=now() WHERE id=$1", [
      uid,
    ]);
    await f.db.query(
      "INSERT INTO channel_consents(user_id,channel,purpose,enabled,evidence) VALUES($1,'whatsapp','marketing',true,'fixture opt-in')",
      [uid],
    );
    assert.equal((await receive("stop001")).status, 200);
    assert.equal(
      (await one(
        f.db,
        "SELECT enabled FROM channel_consents WHERE user_id=$1",
        [uid],
      ))!.enabled,
      false,
    );
    await f.db.query(
      "UPDATE channel_consents SET enabled=true,version=version+1 WHERE user_id=$1",
      [uid],
    );
    assert.equal((await receive("stop001")).status, 200);
    const consent = await one(
      f.db,
      "SELECT enabled,version FROM channel_consents WHERE user_id=$1",
      [uid],
    );
    assert.equal(consent!.enabled, true);
    assert.equal(consent!.version, 3);
    assert.equal((await receive("stop-unknown", "2348031111111")).status, 200);
    await f.db.query(
      "UPDATE users SET contact_phone='+2348031111111' WHERE id=$1",
      [uid],
    );
    assert.equal((await receive("stop-unknown", "2348031111111")).status, 200);
    assert.equal(
      (await one(
        f.db,
        "SELECT enabled FROM channel_consents WHERE user_id=$1",
        [uid],
      ))!.enabled,
      true,
    );
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) n FROM channel_receipts WHERE status='opted_out'",
        ))!.n,
      ),
      2,
    );
  } finally {
    g.easygasDb = prior.db;
    g.easygasLocalVersion = prior.version;
    if (prior.secret === undefined) delete process.env.META_APP_SECRET;
    else process.env.META_APP_SECRET = prior.secret;
    await f.db.close?.();
  }
});

test("LOCAL02-RECEIPT-ORDER: confirmed WhatsApp read supersedes an earlier failure and resists late status downgrades", async () => {
  const f = await fixture();
  try {
    const { recordMetaWebhook } = await import(
      "../apps/web/lib/channel-messaging"
    );
    const mid = id();
    await f.db.query(
      "INSERT INTO message_outbox(id,user_id,channel,recipient,subject,body,dedupe_key,purpose,status,provider_message_id,delivery_status) VALUES($1,$2,'whatsapp','+2348021111118','EasyGas','fixture',$1,'transactional','sent','wa-order001','failed')",
      [mid, f.actors.customer.id],
    );
    const event = (status: string) => ({
      object: "whatsapp_business_account",
      entry: [
        {
          changes: [
            {
              value: {
                statuses: [{ id: "wa-order001", status, timestamp: "1234" }],
              },
            },
          ],
        },
      ],
    });
    for (const status of ["read", "failed", "sent", "read"])
      await f.db.transaction((tx) => recordMetaWebhook(tx, event(status)));
    assert.equal(
      (await one(
        f.db,
        "SELECT delivery_status FROM message_outbox WHERE id=$1",
        [mid],
      ))!.delivery_status,
      "read",
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM channel_receipts"))!.n),
      3,
    );
  } finally {
    await f.db.close?.();
  }
});
