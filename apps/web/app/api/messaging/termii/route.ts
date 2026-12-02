import { NextRequest, NextResponse } from "next/server";
import {
  verifyTermiiSignature,
  recordTermiiReceipt,
} from "../../../../lib/termii-receipts";
import { getDb } from "../../../../lib/db";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const secret = process.env.TERMII_WEBHOOK_SECRET;
  if (!secret || secret.length < 16)
    return new NextResponse("Not configured", { status: 503 });
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
    return new NextResponse("Send JSON", { status: 415 });
  const reader = req.body?.getReader();
  if (!reader) return new NextResponse("Bad request", { status: 400 });
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const r = await reader.read();
    if (r.done) break;
    size += r.value.length;
    if (size > 256000) {
      await reader.cancel();
      return new NextResponse("Too large", { status: 413 });
    }
    chunks.push(r.value);
  }
  const raw = Buffer.concat(chunks);
  if (
    !verifyTermiiSignature(
      raw,
      req.headers.get("x-termii-signature") ?? "",
      secret,
    )
  )
    return new NextResponse("Forbidden", { status: 403 });
  try {
    const db = await getDb();
    return NextResponse.json(
      await db.transaction((tx) =>
        recordTermiiReceipt(tx, JSON.parse(raw.toString("utf8"))),
      ),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch {
    return new NextResponse("Webhook could not be processed", { status: 400 });
  }
}
