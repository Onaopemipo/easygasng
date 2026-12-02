import { fixture } from "./order-tracking-fixture";
import { id } from "../../apps/web/lib/auth";
import { one, type DB } from "../../apps/web/lib/db";
import {
  preparePayment,
  initializePayment,
  reconcilePayment,
} from "../../apps/web/lib/payments/orchestrator";
export async function paymentRecoveryFixture(database?: DB) {
  const f = await fixture(database);
  await f.call("owner", "reauth", { password: "Tracking-fixture-only-123!" });
  await f.db.query("UPDATE settings SET value=$1 WHERE key='payment.gateway'", [
    JSON.stringify({
      enabled: true,
      environment: "test",
      channels: ["card"],
      fee: {
        version: 1,
        currency: "NGN",
        percentageBps: 150,
        fixedKobo: 10000,
        fixedWaivedBelowKobo: 250000,
        capKobo: 200000,
        rounding: "ceil",
        maximumGrossKobo: 10000000,
        bearer: "customer",
      },
      providerAutomaticFees: "off",
      passThroughApproved: true,
      merchantApprovalReference: "SYNTHETIC LOCAL FIXTURE ONLY",
      quoteLifetimeSeconds: 600,
      walletFunding: true,
      walletMinimumKobo: 100,
      walletMaximumKobo: 1000000,
      partialInvoices: false,
    }),
  ]);
  const o = await f.make();
  await f.db.query("UPDATE orders SET payment_method='card' WHERE id=$1", [
    o.id,
  ]);
  const providerIds = new Map<string, string>();
  let providerSequence = 9000;
  const runtime: any = {
    callbackOrigin: "http://127.0.0.1:3003",
    provider: {
      environment: "test",
      initialize: async () => ({
        checkoutUrl: "https://checkout.paystack.com/fixture",
      }),
      verify: async (reference: string) => {
        const r = await one(
          f.db,
          "SELECT a.id,i.quote,i.email_snapshot FROM payment_attempts a JOIN payment_intents i ON i.id=a.intent_id WHERE a.reference=$1",
          [reference],
        );
        return {
          reference,
          status: "success",
          currency: "NGN",
          amountKobo: r!.quote.grossKobo,
          environment: "test",
          providerId:
            providerIds.get(reference) ??
            (providerIds.set(reference, String(++providerSequence)),
            providerIds.get(reference)),
          feeKobo: 500,
          email: r!.email_snapshot,
          attemptId: r!.id,
        };
      },
    },
  };
  const p = await preparePayment(f.db, f.actors.customer.token, {
    purpose: "order",
    orderId: o.id,
    requestKey: id(),
  });
  await initializePayment(
    f.db,
    f.actors.customer.token,
    {
      intentId: p.id,
      acceptedGrossKobo: p.quote.grossKobo,
      acceptedPolicyVersion: p.quote.gatewayPolicyVersion,
    },
    runtime,
  );
  await reconcilePayment(f.db, p.attempt.reference, runtime);
  await f.db.query("UPDATE orders SET status='delivered' WHERE id=$1", [o.id]);
  const request = () =>
    f.call("customer", "refund.request", {
      orderId: o.id,
      reason: "Synthetic local principal refund acceptance",
      acceptWalletCredit: true,
      idempotencyKey: id(),
    });
  const approve = (creditId: string) =>
    f.call("owner", "credit.decide", {
      id: creditId,
      decision: "approved",
      reason: "Admin verifies actual original provider principal",
    });
  return { ...f, o, p, request, approve, runtime };
}
