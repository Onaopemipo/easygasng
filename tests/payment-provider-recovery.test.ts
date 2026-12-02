import test from "node:test";
import assert from "node:assert/strict";
import { PaystackRefundProvider } from "../apps/web/lib/payments/refund-provider";
const result = (overrides: any = {}) => ({
  id: "9876543210987654321",
  reference: "eg_refund_fixture001",
  transaction: "9001",
  domain: "test",
  currency: "NGN",
  amount: 5000,
  status: "processed",
  ...overrides,
});
test("LOCAL02-PROVIDER-REFUND: exact test-only refund reference is reused after a provider conflict and 64-bit identifiers stay strings", async () => {
  const requests: any[] = [];
  const transport: any = async (url: string, init: any) => {
    requests.push({ url, init });
    if (init.method === "POST")
      return Response.json({ status: false }, { status: 409 });
    return Response.json({ status: true, data: [result()] });
  };
  const p = new PaystackRefundProvider("sk_test_fixture", transport);
  const r = await p.createRefund({
    reference: "eg_refund_fixture001",
    transactionId: "9001",
    amountKobo: 5000,
  });
  assert.equal(r.state, "processed");
  assert.equal(r.id, "9876543210987654321");
  assert.equal(requests.length, 2);
  assert.deepEqual(JSON.parse(requests[0].init.body), {
    transaction: "9001",
    amount: 5000,
    currency: "NGN",
    reference: "eg_refund_fixture001",
  });
  assert.equal(
    requests[1].url,
    "https://api.paystack.co/refund?reference=eg_refund_fixture001",
  );
  assert.equal(requests[0].init.redirect, "error");
});
test("LOCAL02-PROVIDER-NEGATIVE: live wrong-currency unsafe identifiers ambiguous lookup and unknown states fail closed", async () => {
  for (const bad of [
    { domain: "live" },
    { currency: "USD" },
    { id: Number.MAX_SAFE_INTEGER + 1 },
    { status: "paid" },
    { amount: 0 },
  ]) {
    const p = new PaystackRefundProvider("sk_test_fixture", (async () =>
      Response.json({ status: true, data: [result(bad)] })) as any);
    await assert.rejects(() => p.findRefund("eg_refund_fixture001"));
  }
  const p = new PaystackRefundProvider("sk_test_fixture", (async () =>
    Response.json({ status: true, data: [result(), result()] })) as any);
  await assert.rejects(() => p.findRefund("eg_refund_fixture001"));
  let calls = 0;
  const x = new PaystackRefundProvider("sk_test_fixture", (async () => {
    calls++;
    return Response.json({ status: true, data: [] });
  }) as any);
  await assert.rejects(() =>
    x.createRefund({
      reference: "bad",
      transactionId: "9001",
      amountKobo: 5000,
    }),
  );
  assert.equal(calls, 0);
});
