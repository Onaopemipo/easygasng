import {
  openFieldRecord,
  sealFieldRecord,
  unhex,
  hexBytes,
} from "./field-crypto";
import {
  validFieldIdentity,
  mergeFieldNotes,
  projectFieldNote,
  type FieldIdentity,
  type FieldNote,
} from "../../packages/business-rules/src/field-offline";
export type OfflineBook = {
  identity: FieldIdentity;
  notes: FieldNote[];
  limited: boolean;
  savedAt: string;
};
export type OfflineIO = {
  secureGet: (k: string) => Promise<string | null>;
  secureSet: (k: string, v: string) => Promise<void>;
  secureRemove: (k: string) => Promise<void>;
  read: (p: string) => Promise<string>;
  write: (p: string, v: string) => Promise<void>;
  remove: (p: string) => Promise<void>;
  digest: (v: string) => Promise<string>;
  random: (n: number) => Promise<Uint8Array>;
  now?: () => number;
};
export function createFieldOfflineStore(io: OfflineIO) {
  let serial = Promise.resolve();
  const now = () => io.now?.() ?? Date.now();
  const run = <T>(fn: () => Promise<T>) => {
    const p = serial.then(fn, fn);
    serial = p.then(
      () => undefined,
      () => undefined,
    );
    return p;
  };
  const scope = async (origin: string) =>
    "easygas.offline." + (await io.digest(new URL(origin).origin));
  async function descriptor(origin: string, token: string) {
    const key = await scope(origin),
      raw = await io.secureGet(key);
    if (!raw) return null;
    const d = JSON.parse(raw);
    if (
      d.tokenHash !== (await io.digest(token)) ||
      d.origin !== new URL(origin).origin ||
      !validFieldIdentity(d.identity, now())
    )
      return null;
    return { key, d };
  }
  async function book(
    origin: string,
    token: string,
  ): Promise<OfflineBook | null> {
    const x = await descriptor(origin, token);
    if (!x) return null;
    const secret = await io.secureGet(x.key + ".key");
    if (!secret)
      throw Error(
        "Offline notes key unavailable. Saved drafts have not been removed.",
      );
    const value = openFieldRecord(
      await io.read(x.d.file),
      unhex(secret),
      x.d.identity.userId,
    );
    if (
      value.version !== 1 ||
      value.notes?.some(
        (n: any) =>
          !n ||
          ![
            "id",
            "reference",
            "label",
            "status",
            "address",
            "contact",
            "schedule",
            "details",
            "savedAt",
          ].every((k) => typeof n[k] === "string") ||
          !Number.isFinite(Date.parse(n.savedAt)),
      ) ||
      value.origin !== x.d.origin ||
      value.tokenHash !== x.d.tokenHash ||
      JSON.stringify(value.identity) !== JSON.stringify(x.d.identity) ||
      !Array.isArray(value.notes) ||
      value.notes.length > 200
    )
      throw Error("Offline notes identity mismatch. Reconnect to refresh.");
    return value;
  }
  async function save(
    origin: string,
    token: string,
    identity: FieldIdentity,
    notes: FieldNote[],
    limited: boolean,
  ) {
    if (!validFieldIdentity(identity, now()))
      throw Error("Offline session expired. Reconnect and sign in.");
    const k = await scope(origin),
      oldRaw = await io.secureGet(k),
      old = (() => {
        try {
          return oldRaw ? JSON.parse(oldRaw) : null;
        } catch {
          return null;
        }
      })();
    let secret = await io.secureGet(k + ".key");
    if (!secret) {
      secret = hexBytes(await io.random(32));
      await io.secureSet(k + ".key", secret);
    }
    const file =
        (await io.digest(k)) + "." + hexBytes(await io.random(16)) + ".sealed",
      tokenHash = await io.digest(token),
      canonical = new URL(origin).origin;
    const value = {
      version: 1,
      userId: identity.userId,
      origin: canonical,
      tokenHash,
      identity,
      notes,
      limited,
      savedAt: new Date(now()).toISOString(),
    };
    await io.write(
      file,
      sealFieldRecord(value, unhex(secret), await io.random(24)),
    );
    await io.secureSet(
      k,
      JSON.stringify({ origin: canonical, tokenHash, identity, file }),
    );
    if (old?.file && old.file !== file)
      await io.remove(old.file).catch(() => {});
    return value;
  }
  return {
    load: (origin: string, token: string) => run(() => book(origin, token)),
    remember: (origin: string, token: string, me: any) =>
      run(async () => {
        const g = me.fieldOffline,
          u = me.user;
        const identity: FieldIdentity = {
          userId: u?.id,
          role: u?.role,
          branchId: u?.branchId,
          name: u?.name ?? "",
          verifiedAt: g?.verifiedAt,
          expiresAt: g?.expiresAt,
        };
        if (
          !token ||
          !validFieldIdentity(identity, now()) ||
          g?.userId !== identity.userId ||
          g?.role !== identity.role ||
          g?.branchId !== identity.branchId
        )
          return null;
        const old = await book(origin, token).catch(() => null);
        return save(
          origin,
          token,
          identity,
          old?.identity.userId === identity.userId &&
            old.identity.branchId === identity.branchId &&
            old.identity.role === identity.role
            ? old.notes
            : [],
          old?.limited ?? false,
        );
      }),
    capture: (
      origin: string,
      token: string,
      action: string,
      data: any,
      result: any,
    ) =>
      run(async () => {
        if (data !== undefined) return;
        const endpoint = action.split("?")[0];
        if (!["orders", "bookings", "technician.jobs"].includes(endpoint))
          return;
        const old = await book(origin, token);
        if (!old) return;
        const expected =
          old.identity.role === "driver"
            ? "orders"
            : endpoint === "bookings"
              ? "bookings"
              : "technician.jobs";
        if (endpoint !== expected) return;
        const rows = Array.isArray(result) ? result : result?.rows;
        if (!Array.isArray(rows)) return;
        const savedAt = new Date(now()).toISOString();
        const notes = rows
          .map((r) => projectFieldNote(old.identity, r, savedAt))
          .filter(Boolean) as FieldNote[];
        const p = new URLSearchParams(action.split("?")[1]);
        const merged = mergeFieldNotes(
          old.notes,
          notes,
          endpoint === "orders" && p.get("active") === "1" && !p.has("id"),
        );
        if (p.has("id") && !notes.length)
          merged.notes = merged.notes.filter((n) => n.id !== p.get("id"));
        return save(
          origin,
          token,
          old.identity,
          merged.notes,
          merged.limited || Number(result?.total) > 200,
        );
      }),
    forget: (origin: string, token?: string) =>
      run(async () => {
        const k = await scope(origin),
          raw = await io.secureGet(k);
        if (!raw) return;
        if (token && JSON.parse(raw).tokenHash !== (await io.digest(token)))
          return;
        await io.secureRemove(k);
        await io.secureRemove(k + ".key");
        const d = JSON.parse(raw);
        if (d.file) await io.remove(d.file).catch(() => {});
      }),
  };
}
