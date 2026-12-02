import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { AppError } from "../../../lib/auth";
import { getDb } from "../../../lib/db";
import { assertRequestOrigin } from "../../../lib/request-origin";
import { searchDeliveryAddress } from "../../../lib/delivery-address-search";
export const runtime = "nodejs";
export async function POST(req: NextRequest) {
  const headers = { "Cache-Control": "no-store" };
  try {
    assertRequestOrigin(req);
    if (req.headers.get("content-type")?.split(";")[0] !== "application/json")
      throw new AppError(415, "Send JSON content.");
    const reader = req.body?.getReader();
    if (!reader) throw new AppError(400, "Enter a delivery address.");
    let bytes = 0,
      text = "";
    const decoder = new TextDecoder();
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 2048) {
        await reader.cancel();
        throw new AppError(413, "Address is too long.");
      }
      text += decoder.decode(value, { stream: true });
    }
    let input;
    try {
      input = JSON.parse(text + decoder.decode());
    } catch {
      throw new AppError(400, "Enter a valid delivery address.");
    }
    return NextResponse.json(
      await searchDeliveryAddress(await getDb(), input),
      { headers },
    );
  } catch (e) {
    const status =
      e instanceof AppError ? e.status : e instanceof ZodError ? 400 : 503;
    return NextResponse.json(
      {
        error:
          e instanceof AppError
            ? e.message
            : status === 400
              ? "Enter a complete street address and delivery area."
              : "Address lookup is unavailable. Choose on the map or paste a map link.",
      },
      { status, headers },
    );
  }
}
