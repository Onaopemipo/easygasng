import { paymentRecoveryFixture as setup } from "./helpers/payment-recovery-fixture";
import test from "node:test";
import assert from "node:assert/strict";
import { fixture } from "./helpers/order-tracking-fixture";
import { id, actor, digest } from "../apps/web/lib/auth";
import { one } from "../apps/web/lib/db";
import {
  preparePayment,
  initializePayment,
  reconcilePayment,
} from "../apps/web/lib/payments/orchestrator";
import {
  recoverProviderRefund,
  providerRefundAction,
  type ProviderRefund,
} from "../apps/web/lib/payments/refunds";
import { paystackReport } from "../apps/web/lib/payments/reporting";
import { settlementAction } from "../apps/web/lib/payments/settlements";
test("LOCAL02-REFUND: approval reserves original provider principal, timeout recovery posts once without wallet credit or receipt rewrite", async () => {
  const f = await setup();
  try {
    const initialPosting = await one(f.db, "SELECT * FROM payment_postings");
    const c = await f.request();
    await f.approve(c.id);
    await f.approve(c.id);
    const rows = (
      await f.db.query("SELECT * FROM payment_refunds WHERE credit_id=$1", [
        c.id,
      ])
    ).rows;
    assert.equal(rows.length, 1);
    const r = rows[0];
    assert.equal(
      (await one(f.db, "SELECT status FROM credit_requests WHERE id=$1", [
        c.id,
      ]))!.status,
      "pending",
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM wallet_entries"))!.n),
      0,
    );
    let calls = 0;
    let stored: ProviderRefund | null = null;
    const provider: any = {
      environment: "test",
      findRefund: async () => stored,
      createRefund: async (input: any) => {
        calls++;
        stored = {
          id: "12001",
          reference: input.reference,
          transactionId: "9001",
          amountKobo: input.amountKobo,
          currency: "NGN",
          environment: "test",
          state: "pending",
        };
        throw new Error("Provider accepted but response lost");
      },
    };
    assert.equal(
      (await recoverProviderRefund(f.db, r.id, provider)).status,
      "unknown",
    );
    assert.equal(calls, 1);
    stored = { ...stored!, state: "processed" };
    const results = await Promise.all(
      [1, 2, 3].map(() => recoverProviderRefund(f.db, r.id, provider)),
    );
    assert.ok(results.some((x) => x.status === "processed"));
    assert.equal(calls, 1);
    assert.equal(
      (await one(f.db, "SELECT status FROM credit_requests WHERE id=$1", [
        c.id,
      ]))!.status,
      "approved",
    );
    assert.equal(
      (await one(f.db, "SELECT payment_status FROM orders WHERE id=$1", [
        f.o.id,
      ]))!.payment_status,
      "refunded",
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM wallet_entries"))!.n),
      0,
    );
    assert.deepEqual(
      await one(f.db, "SELECT * FROM payment_postings"),
      initialPosting,
    );
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) n FROM notifications WHERE title='Provider refund confirmed'",
        ))!.n,
      ),
      1,
    );
    await assert.rejects(
      () =>
        f.db.query("UPDATE payment_refunds SET amount_kobo=1 WHERE id=$1", [
          r.id,
        ]),
      /immutable|Append-only/,
    );
    await assert.rejects(
      () => f.db.query("DELETE FROM payment_refunds WHERE id=$1", [r.id]),
      /immutable|Append-only/,
    );
    await assert.rejects(
      () =>
        f.call("owner", "credit.decide", {
          id: c.id,
          decision: "rejected",
          reason: "Cannot reverse a confirmed original provider refund",
        }),
      /already approved/,
    );
  } finally {
    await f.db.close?.();
  }
});
test("LOCAL02-REFUND-NEGATIVE: pending failure mismatches and denied staff never fabricate a refund or wallet credit", async () => {
  const f = await setup();
  try {
    const c = await f.request();
    await f.approve(c.id);
    const r = (await one(f.db, "SELECT * FROM payment_refunds"))!;
    await assert.rejects(
      () =>
        providerRefundAction(
          f.db,
          f.actors.customer.token,
          { id: r.id },
          {} as any,
        ),
      /permission/,
    );
    await f.db.query(
      "INSERT INTO staff_privilege_overrides(user_id,privilege,effect,changed_by,role_at_change,branch_at_change) VALUES($1,'finance.manage','deny',$2,'owner','lagos')",
      [f.actors.owner.id, f.actors.owner.id],
    );
    await assert.rejects(
      () =>
        providerRefundAction(
          f.db,
          f.actors.owner.token,
          { id: r.id },
          {} as any,
        ),
      /revoked/,
    );
    // Direct mismatched amount must leave the approved principal reserved and pending.
    const bad: any = {
      environment: "test",
      findRefund: async () => ({
        id: "12002",
        reference: r.reference,
        transactionId: "9001",
        amountKobo: 1,
        currency: "NGN",
        environment: "test",
        state: "processed",
      }),
      createRefund: async () => {
        throw new Error("must not create");
      },
    };
    assert.equal(
      (await recoverProviderRefund(f.db, r.id, bad)).status,
      "unknown",
    );
    const failed: any = {
      ...bad,
      findRefund: async () => ({
        ...(await bad.findRefund()),
        amountKobo: Number(r.amount_kobo),
        state: "failed",
      }),
    };
    assert.equal(
      (await recoverProviderRefund(f.db, r.id, failed)).status,
      "failed",
    );
    assert.equal(
      (await one(f.db, "SELECT status FROM credit_requests WHERE id=$1", [
        c.id,
      ]))!.status,
      "pending",
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM wallet_entries"))!.n),
      0,
    );
    await assert.rejects(
      () =>
        f.call("customer", "refund.request", {
          orderId: f.o.id,
          reason: "Second refund cannot bypass unresolved provider outcome",
          acceptWalletCredit: true,
          idempotencyKey: id(),
        }),
      /awaiting/,
    );
  } finally {
    await f.db.close?.();
  }
});
test("LOCAL02-SETTLEMENT: discrepancies stay visible, exact statement matches allocate once, replay and branch guards preserve all financial ledgers", async () => {
  const f = await setup();
  try {
    const owner = await actor(f.db, f.actors.owner.token),
      p = (await one(f.db, "SELECT * FROM payment_postings"))!;
    const write = (d: any) =>
      f.db.transaction((tx) =>
        settlementAction(tx, "finance.settlement.review", owner, d),
      );
    const base = {
      branchId: "lagos",
      providerReference: "SYNTHETIC-PAYOUT-001",
      bankReference: "SYNTHETIC-STATEMENT-001",
      postingIds: [p.id],
      bankAmountKobo: Number(p.gross_kobo) - 500,
      adjustmentKobo: 0,
      adjustmentReason:
        "Fixture provider statement has no additional adjustment",
      requestKey: id(),
    };
    const before = await f.db.query("SELECT * FROM verified_payments");
    const mismatch = await write({
      ...base,
      bankAmountKobo: base.bankAmountKobo - 1,
    });
    assert.equal(mismatch.state, "discrepancy");
    assert.equal(mismatch.varianceKobo, -1);
    assert.equal(
      Number(
        (await one(f.db, "SELECT count(*) n FROM payment_settlement_items"))!.n,
      ),
      0,
    );
    const d = { ...base, requestKey: id() };
    const matched = await write(d);
    assert.equal(matched.state, "matched");
    assert.equal((await write(d)).replayed, true);
    await assert.rejects(
      () => write({ ...d, requestKey: id() }),
      /already reconciled/,
    );
    await assert.rejects(
      () =>
        write({
          ...d,
          requestKey: id(),
          bankReference: "DIFFERENT-BANK",
          providerReference: "OTHER-PAYOUT",
        }),
      /already allocated/,
    );
    await assert.rejects(
      () => write({ ...d, bankAmountKobo: d.bankAmountKobo + 1 }),
      /conflicts/,
    );
    const customer = await actor(f.db, f.actors.customer.token);
    await assert.rejects(
      () =>
        settlementAction(f.db, "finance.settlements", customer, {
          branchId: "lagos",
        }),
      /permission/,
    );
    assert.deepEqual(
      (await f.db.query("SELECT * FROM verified_payments")).rows,
      before.rows,
    );
    const history = await settlementAction(f.db, "finance.settlements", owner, {
      branchId: "lagos",
      limit: 1,
    });
    assert.equal(history.hasMore, true);
    assert.equal(
      (
        await settlementAction(f.db, "finance.settlements", owner, {
          branchId: "lagos",
          limit: 1,
          after: history.nextCursor,
        })
      ).rows.length,
      1,
    );
    await assert.rejects(
      () =>
        f.db.query(
          "UPDATE payment_settlement_reviews SET variance_kobo=0 WHERE id=$1",
          [mismatch.id],
        ),
      /immutable|Append-only/,
    );
  } finally {
    await f.db.close?.();
  }
});
test("LOCAL02-COLLECTIONS: stable scoped pagination reaches every collection without repeats and rejects foreign cursors", async () => {
  const f = await setup();
  try {
    const owner = await actor(f.db, f.actors.owner.token);
    const scope = {
      from: new Date(Date.now() - 86400000).toISOString(),
      to: new Date(Date.now() + 86400000).toISOString(),
      limit: 1,
    };
    const report = await paystackReport(f.db, owner, scope);
    assert.equal(report.rows.length, 1);
    assert.equal(report.hasMore, false);
    await assert.rejects(
      () => paystackReport(f.db, owner, { ...scope, after: id() }),
      /valid collections cursor/,
    );
    for (const amountKobo of [10000, 20000]) {
      const quote = await preparePayment(f.db, f.actors.customer.token, {
        purpose: "wallet",
        amountKobo,
        requestKey: id(),
      });
      await initializePayment(
        f.db,
        f.actors.customer.token,
        {
          intentId: quote.id,
          acceptedGrossKobo: quote.quote.grossKobo,
          acceptedPolicyVersion: quote.quote.gatewayPolicyVersion,
        },
        f.runtime,
      );
      await reconcilePayment(f.db, quote.attempt.reference, f.runtime);
    }
    const ids: string[] = [];
    let after: string | undefined;
    do {
      const page = await paystackReport(f.db, owner, {
        ...scope,
        ...(after ? { after } : {}),
      });
      ids.push(...page.rows.map((r: any) => r.id));
      after = page.nextCursor ?? undefined;
    } while (after);
    assert.equal(ids.length, 3);
    assert.equal(new Set(ids).size, 3);
    await assert.rejects(
      () =>
        paystackReport(f.db, owner, {
          ...scope,
          purpose: "wallet",
          after: report.rows[0].id,
        }),
      /valid collections cursor/,
    );
  } finally {
    await f.db.close?.();
  }
});
test("LOCAL02-HOLD: live keys and unconfigured refund processing cannot start a provider operation", async () => {
  const { paystackRefundRuntime, PaystackRefundProvider } = await import(
    "../apps/web/lib/payments/refund-provider"
  );
  assert.throws(() => paystackRefundRuntime({}), /disabled/);
  assert.throws(
    () =>
      paystackRefundRuntime({
        EASYGAS_PAYSTACK_REFUNDS_ENABLED: "true",
        EASYGAS_PAYSTACK_ENABLED: "true",
        EASYGAS_PAYSTACK_MODE: "live",
        EASYGAS_PAYMENT_DATA_CLASS: "synthetic",
        PAYSTACK_TEST_SECRET_KEY: "sk_live_fixture",
      }),
    /sandbox/,
  );
  assert.throws(
    () => new PaystackRefundProvider("sk_live_not_allowed"),
    /unavailable/,
  );
});
test("LOCAL02-PARTIAL-REFUND: principal allocations exhaust exactly once across partial then remaining refunds, excluding processing charges", async () => {
  const f = await setup();
  try {
    const credit = await f.call("customer", "refund.request", {
      orderId: f.o.id,
      lines: [{ source: "product:hose", quantity: 1 }],
      reason: "Synthetic line-only original provider refund",
      acceptWalletCredit: true,
      idempotencyKey: id(),
    });
    await f.approve(credit.id);
    let sequence = 13000;
    const provider: any = {
      environment: "test",
      findRefund: async () => null,
      createRefund: async (d: any) => ({
        id: String(++sequence),
        reference: d.reference,
        transactionId: "9001",
        amountKobo: d.amountKobo,
        currency: "NGN",
        environment: "test",
        state: "processed",
      }),
    };
    const a = (await one(
      f.db,
      "SELECT * FROM payment_refunds WHERE credit_id=$1",
      [credit.id],
    ))!;
    assert.equal(Number(a.amount_kobo), 350000);
    await recoverProviderRefund(f.db, a.id, provider);
    assert.equal(
      (await one(f.db, "SELECT payment_status FROM orders WHERE id=$1", [
        f.o.id,
      ]))!.payment_status,
      "verified",
    );
    const remaining = await f.request();
    await f.approve(remaining.id);
    const b = (await one(
      f.db,
      "SELECT * FROM payment_refunds WHERE credit_id=$1",
      [remaining.id],
    ))!;
    assert.equal(Number(b.amount_kobo), 500000);
    await recoverProviderRefund(f.db, b.id, provider);
    assert.equal(
      Number(
        (await one(f.db, "SELECT sum(amount_kobo) n FROM payment_refunds"))!.n,
      ),
      850000,
    );
    assert.equal(
      Number((await one(f.db, "SELECT count(*) n FROM wallet_entries"))!.n),
      0,
    );
    assert.equal(
      (await one(f.db, "SELECT payment_status FROM orders WHERE id=$1", [
        f.o.id,
      ]))!.payment_status,
      "refunded",
    );
  } finally {
    await f.db.close?.();
  }
});
test("LOCAL02-LEASE: a late provider result cannot downgrade a replacement worker confirmation", async () => {
  const f = await setup();
  try {
    const credit = await f.request();
    await f.approve(credit.id);
    const r = (await one(
      f.db,
      "SELECT * FROM payment_refunds WHERE credit_id=$1",
      [credit.id],
    ))!;
    let announce: () => void;
    const started = new Promise<void>((resolve) => (announce = resolve));
    let release: (value: any) => void;
    const late: any = {
      environment: "test",
      findRefund: async () => {
        announce();
        return new Promise((resolve) => (release = resolve));
      },
      createRefund: async () => {
        throw new Error("No duplicate creation");
      },
    };
    const first = recoverProviderRefund(f.db, r.id, late);
    await started;
    await f.db.query(
      "UPDATE payment_refunds SET lease_until=now()-interval '1 second' WHERE id=$1",
      [r.id],
    );
    const result = {
      id: "14001",
      reference: r.reference,
      transactionId: "9001",
      amountKobo: Number(r.amount_kobo),
      currency: "NGN",
      environment: "test",
      state: "processed",
    };
    await recoverProviderRefund(f.db, r.id, {
      ...late,
      findRefund: async () => result,
    });
    release!({ ...result, state: "pending" });
    await first;
    assert.equal(
      (await one(f.db, "SELECT state FROM payment_refunds WHERE id=$1", [
        r.id,
      ]))!.state,
      "processed",
    );
    assert.equal(
      Number(
        (await one(
          f.db,
          "SELECT count(*) n FROM notifications WHERE title='Provider refund confirmed'",
        ))!.n,
      ),
      1,
    );
  } finally {
    await f.db.close?.();
  }
});
test('LOCAL02-SERVICE-REFUND: a paid failed service returns verified principal through the provider without certifying work or creating wallet credit',async()=>{
 const {fixture:serviceFixture,begin}=await import('./helpers/service-fixture');const f=await serviceFixture();try{
  const b=await begin(f);await f.call('technician','reauth',{password:'Services-fixture-only-123!'});let record=(await f.call('technician','bookings')).find((x:any)=>x.id===b.id);const quote=await f.call('technician','booking.quote',{bookingId:b.id,labourKobo:100000,lines:[],notes:'Synthetic actual service scope after assessment'});await f.call('customer','booking.quote.decide',{bookingId:b.id,quoteId:quote.id,approved:true});
  const review=await f.call('technician','booking.quote.request_review',{bookingId:b.id,quoteId:quote.id,reason:'Independent local provider service quote review'});await f.call('owner','approval.decide',{id:review.id,decision:'approve',reason:'Admin verifies exact synthetic service scope'});
  await f.db.query("UPDATE settings SET value=$1 WHERE key='payment.gateway'",[JSON.stringify({enabled:true,environment:'test',channels:['card'],fee:{version:1,currency:'NGN',percentageBps:150,fixedKobo:10000,fixedWaivedBelowKobo:250000,capKobo:200000,rounding:'ceil',maximumGrossKobo:10000000,bearer:'customer'},providerAutomaticFees:'off',passThroughApproved:true,merchantApprovalReference:'SYNTHETIC LOCAL SERVICE ONLY',quoteLifetimeSeconds:600,walletFunding:false,walletMinimumKobo:100,walletMaximumKobo:1000000,partialInvoices:false})]);
  const runtime:any={callbackOrigin:'http://127.0.0.1:3003',provider:{environment:'test',initialize:async()=>({checkoutUrl:'https://checkout.paystack.com/fixture'}),verify:async(reference:string)=>{const r=await one(f.db,'SELECT a.id,i.quote,i.email_snapshot FROM payment_attempts a JOIN payment_intents i ON i.id=a.intent_id WHERE a.reference=$1',[reference]);return {reference,status:'success',currency:'NGN',amountKobo:r!.quote.grossKobo,environment:'test',providerId:'9100',feeKobo:500,email:r!.email_snapshot,attemptId:r!.id};}}};
  const payment=await preparePayment(f.db,f.actors.customer.token,{purpose:'service',bookingId:b.id,requestKey:id()});await initializePayment(f.db,f.actors.customer.token,{intentId:payment.id,acceptedGrossKobo:payment.quote.grossKobo,acceptedPolicyVersion:payment.quote.gatewayPolicyVersion},runtime);await reconcilePayment(f.db,payment.attempt.reference,runtime);
  record=(await f.call('technician','bookings')).find((x:any)=>x.id===b.id);await f.call('technician','booking.work.start',{bookingId:b.id,version:record.version,reason:'Verified service scope and payment before attempted work'});
  await f.call('technician','booking.report',{bookingId:b.id,outcome:'unable',responses:[{id:'equipment_check',passed:false,notes:'Synthetic equipment failure prevents completion'}],findings:'Documented synthetic inability to complete work safely',workPerformed:'Assessment only; no successful safety clearance',recommendations:'Independent service review before any further work'});
  const before=await one(f.db,'SELECT * FROM service_reports WHERE booking_id=$1',[b.id]);const credit=await f.call('customer','booking.refund.request',{bookingId:b.id,refundScope:'service',acceptWalletCredit:true,reason:'Return verified funds for the unsuccessful service'});await f.call('owner','credit.decide',{id:credit.id,decision:'approved',reason:'Admin confirms refund of the actual provider-paid service'});
  const leg=(await one(f.db,'SELECT * FROM payment_refunds WHERE credit_id=$1',[credit.id]))!;
  await recoverProviderRefund(f.db,leg.id,{environment:'test',findRefund:async()=>null,createRefund:async(d:any)=>({id:'15001',reference:d.reference,transactionId:'9100',amountKobo:d.amountKobo,currency:'NGN',environment:'test',state:'processed'})});
  assert.equal((await one(f.db,'SELECT status FROM credit_requests WHERE id=$1',[credit.id]))!.status,'approved');assert.equal((await one(f.db,'SELECT status FROM service_bookings WHERE id=$1',[b.id]))!.status,'failed');assert.deepEqual(await one(f.db,'SELECT * FROM service_reports WHERE booking_id=$1',[b.id]),before);assert.equal(Number((await one(f.db,'SELECT count(*) n FROM wallet_entries'))!.n),0);
 }finally{await f.db.close?.();}
});
