import { AppError } from "../auth";
import { paystackRuntime } from "./runtime";
import { PaymentProviderError } from "./paystack-provider";
import type { ProviderRefund, RefundProvider } from "./refunds";
const refPattern = /^[a-zA-Z0-9_-]{8,64}$/;
const providerId = (v: unknown) => {
  if (
    (typeof v === "number" && Number.isSafeInteger(v) && v > 0) ||
    (typeof v === "string" && /^[0-9]+$/.test(v))
  )
    return String(v);
  throw new PaymentProviderError("refund_id");
};
export class PaystackRefundProvider implements RefundProvider {
  readonly environment = "test" as const;
  constructor(
    private secret: string,
    private transport: typeof fetch = fetch,
  ) {
    if (!/^sk_test_[a-zA-Z0-9]+$/.test(secret))
      throw new PaymentProviderError("test_key_required");
  }
  private async request(path: string, body?: unknown) {
    let r: Response;
    try {
      r = await this.transport("https://api.paystack.co" + path, {
        method: body ? "POST" : "GET",
        headers: {
          Authorization: "Bearer " + this.secret,
          "Content-Type": "application/json",
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: AbortSignal.timeout(15000),
        redirect: "error",
      });
    } catch {
      throw new PaymentProviderError("refund_transport_unknown", true);
    }
    if (!r.ok)
      throw new PaymentProviderError(
        "http_" + r.status,
        r.status === 409 || r.status === 429 || r.status >= 500,
      );
    let value: any;
    try {
      value = await r.json();
    } catch {
      throw new PaymentProviderError("refund_response");
    }
    if (value.status !== true || value.data === undefined)
      throw new PaymentProviderError("refund_response");
    return value.data;
  }
  private parse(v: any): ProviderRefund {
    if (
      !v ||
      v.domain !== "test" ||
      v.currency !== "NGN" ||
      !refPattern.test(v.reference) ||
      !Number.isSafeInteger(v.amount) ||
      v.amount <= 0 ||
      ![
        "pending",
        "processing",
        "processed",
        "failed",
        "needs-attention",
      ].includes(v.status)
    )
      throw new PaymentProviderError("refund_mismatch");
    return {
      id: providerId(v.id),
      reference: v.reference,
      transactionId: providerId(
        typeof v.transaction === "object" ? v.transaction.id : v.transaction,
      ),
      amountKobo: v.amount,
      currency: "NGN",
      environment: "test",
      state: v.status === "needs-attention" ? "needs_attention" : v.status,
    };
  }
  async findRefund(reference: string) {
    if (!refPattern.test(reference))
      throw new PaymentProviderError("refund_reference");
    const data = await this.request(
      "/refund?reference=" + encodeURIComponent(reference),
    );
    if (!Array.isArray(data) || data.length > 1)
      throw new PaymentProviderError("refund_lookup_ambiguous");
    return data.length ? this.parse(data[0]) : null;
  }
  async createRefund(input: {
    reference: string;
    transactionId: string;
    amountKobo: number;
  }) {
    if (
      !refPattern.test(input.reference) ||
      !Number.isSafeInteger(input.amountKobo) ||
      input.amountKobo <= 0 ||
      !/^[0-9]+$/.test(input.transactionId)
    )
      throw new PaymentProviderError("refund_input");
    try {
      return this.parse(
        await this.request("/refund", {
          transaction: input.transactionId,
          amount: input.amountKobo,
          currency: "NGN",
          reference: input.reference,
        }),
      );
    } catch (error) {
      if (error instanceof PaymentProviderError && error.code === "http_409") {
        const found = await this.findRefund(input.reference);
        if (found) return found;
      }
      throw error;
    }
  }
}
export function paystackRefundRuntime(
  env: NodeJS.ProcessEnv = process.env,
): RefundProvider {
  if (env.EASYGAS_PAYSTACK_REFUNDS_ENABLED !== "true")
    throw new AppError(
      503,
      "Provider refund processing is disabled. Approved requests are retained for review.",
    );
  paystackRuntime(env);
  return new PaystackRefundProvider(env.PAYSTACK_TEST_SECRET_KEY!);
}
