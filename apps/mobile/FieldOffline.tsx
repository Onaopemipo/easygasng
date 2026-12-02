import { ScreenCanvas } from "./ScreenCanvas";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  View,
  ScrollView,
  Image,
  Pressable,
  useWindowDimensions,
  StatusBar,
} from "react-native";
import { Card, Copy, Title, Button, type CustomerAPI } from "./CustomerUI";
import { TextInput } from "./typography";
import { ContextSheet } from "./ContextSheet";
import { useTheme } from "./theme";
import { fieldOfflineStore } from "./field-offline-native";
import type { OfflineBook } from "./field-offline-store";
import {
  validFieldIdentity,
  fieldReadDeadline,
} from "../../packages/business-rules/src/field-offline";
import { technicianReplayCheck } from "../../packages/business-rules/src/technician-recovery";
import {
  fieldDraftSummary,
  canResumeFieldDraft,
} from "../../packages/business-rules/src/field-offline";
import {
  fieldQueue,
  readFieldEvent,
  setFieldReview,
  acknowledgeFieldEvent,
  syncDriverFieldQueue,
  syncTechnicianFieldQueue,
  type FieldEvent,
} from "./field-queue";
import { photoUploader } from "./DriverPhoto";
const when = (s: string) =>
  new Date(s).toLocaleString("en-NG", { timeZone: "Africa/Lagos" });
export function FieldOfflineNotes({
  book,
  origin,
  token,
  api,
  onReconnect,
  onClose,
  embedded = false,
}: {
  book: OfflineBook;
  origin: string;
  token: string;
  api?: CustomerAPI;
  onReconnect: () => Promise<void>;
  onClose?: () => void;
  embedded?: boolean;
}) {
  const { colors, dark } = useTheme();
  const Canvas = embedded ? View : ScreenCanvas;
  const { height } = useWindowDimensions();
  const [clock, setClock] = useState(Date.now());
  useEffect(() => {
    const t = setInterval(() => setClock(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const busyRef = useRef(false);
  const [recordPage, setRecordPage] = useState(0);
  const [selectedNote, setSelectedNote] = useState<
    OfflineBook["notes"][number] | null
  >(null);
  const [recordsLoaded, setRecordsLoaded] = useState(false);
  const [q, setQ] = useState(""),
    [page, setPage] = useState(0),
    [records, setRecords] = useState<FieldEvent[]>([]),
    [selected, setSelected] = useState<FieldEvent | null>(null),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  const live = useRef(true);
  useEffect(() => {
    live.current = true;
    return () => {
      live.current = false;
    };
  }, []);
  const reload = async () => {
    if (!validFieldIdentity(book.identity)) return;
    const rows = await fieldQueue(book.identity.userId, true);
    if (live.current) {
      setRecordsLoaded(true);
      setRecordPage((p) =>
        Math.min(p, Math.max(0, Math.ceil(rows.length / 10) - 1)),
      );
      setRecords(
        rows.filter((e) =>
          e.tripId.startsWith(
            book.identity.role === "driver" ? "order:" : "booking:",
          ),
        ),
      );
    }
  };
  useEffect(() => {
    reload().catch(() =>
      setMessage(
        "Saved records could not be read. Nothing has been discarded.",
      ),
    );
  }, [book.identity.userId]);
  const action = async (fn: () => Promise<unknown>) => {
    if (busyRef.current) return;
    if (!validFieldIdentity(book.identity)) {
      setMessage(
        "Saved session expired. Reconnect and sign in to view retained notes.",
      );
      return;
    }
    busyRef.current = true;
    setBusy(true);
    setMessage("");
    try {
      await fn();
    } catch (e: any) {
      if (live.current)
        setMessage(e.message ?? "Unable to continue. Saved records retained.");
    } finally {
      busyRef.current = false;
      if (live.current) setBusy(false);
    }
  };
  const rows = book.notes.filter((n) =>
    [n.reference, n.label, n.address]
      .join(" ")
      .toLowerCase()
      .includes(q.toLowerCase()),
  );
  const review = selected ? fieldDraftSummary(selected) : null;
  async function check(resume = false) {
    if (!api || !selected)
      throw Error("Reconnect to check the server. No draft has been replayed.");
    const kind = selected.tripId.startsWith("booking:")
      ? "booking"
      : "tracking";
    if (selected.kind !== "photo") {
      const receipt = await api(
        kind + ".operation?key=" + encodeURIComponent(selected.operationKey),
      );
      if (receipt.status === "COMMITTED") {
        await acknowledgeFieldEvent(book.identity.userId, selected.id);
        await reload();
        setSelected(null);
        setMessage(
          "Original request was confirmed by the server. Retained copy reconciled; no duplicate sent.",
        );
        return;
      }
    }
    if (!resume) {
      setMessage(
        "No confirmed receipt found. Draft retained; use the current job workflow or keep it for office review.",
      );
      return;
    }
    const id = selected.tripId.slice(selected.tripId.indexOf(":") + 1),
      current = await api(
        (kind === "booking" ? "bookings" : "orders") +
          "?id=" +
          encodeURIComponent(id),
      );
    if (
      !canResumeFieldDraft(
        selected,
        book.identity,
        current.find((r: any) => r.id === id),
      )
    )
      throw Error(
        "Assignment, version or scope changed. Keep this record for office review; original evidence retained.",
      );
    if (kind === "booking")
      technicianReplayCheck(
        book.identity.userId,
        {
          action: String(selected.payload.serviceAction),
          bookingId: id,
          version: Number(selected.payload.bookingVersion),
          input: selected.payload.input,
        },
        current.find((r: any) => r.id === id),
      );
    else if (
      selected.kind !== "photo" &&
      ![
        "dispatch.respond",
        "delivery.pickup",
        "delivery.arrived",
        "delivery.help",
        "order.transition",
        "driver.complete",
      ].includes(String(selected.payload.deliveryAction))
    )
      throw Error(
        "This saved action requires its current online workflow; no automatic replay is allowed.",
      );
    await setFieldReview(book.identity.userId, selected.id, false);
    await reload();
    setMessage(
      "Current assignment checked. The original request is ready for online reconciliation; no new request was created.",
    );
  }
  if (!validFieldIdentity(book.identity, clock))
    return (
      <Canvas
        style={{ flex: 1, backgroundColor: colors.background, padding: 18 }}
      >
        <Card>
          <Title>Saved session expired</Title>
          <Copy>
            Reconnect and sign in to read saved notes. Encrypted drafts remain
            on this device.
          </Copy>
          <Button
            label="Reconnect and sign in"
            onPress={() =>
              onReconnect().catch((e: any) => setMessage(e.message))
            }
          />
          {!!message && <Copy>{message}</Copy>}
          {onClose && <Button label="Back" secondary onPress={onClose} />}
        </Card>
      </Canvas>
    );
  return (
    <Canvas
      style={{
        ...(embedded
          ? { height: Math.max(180, Math.min(600, height * 0.55)) }
          : { flex: 1 }),
        backgroundColor: colors.background,
        padding: 18,
      }}
    >
      {!embedded && (
        <StatusBar barStyle={dark ? "light-content" : "dark-content"} />
      )}
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ gap: 14, paddingBottom: 24 }}
      >
        <Title>Saved field notes</Title>
        <Copy>
          {book.identity.name} · {book.identity.role}
        </Copy>
        <Copy>
          Read only · saved {when(book.savedAt)} WAT. These notes may be out of
          date. Office assignment and current server checks are still required.
        </Copy>
        <Button
          label={busy ? "Checking connection…" : "Reconnect and refresh"}
          disabled={busy}
          onPress={() => action(onReconnect)}
        />
        {onClose && <Button label="Back" secondary onPress={onClose} />}
        {!!message && <Copy>{message}</Copy>}
        <Copy>Search saved assignments</Copy>
        <TextInput
          accessibilityLabel="Search saved assignments"
          value={q}
          onChangeText={(v) => {
            setQ(v);
            setPage(0);
          }}
          style={{
            minHeight: 48,
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 12,
            padding: 12,
            color: colors.text,
            backgroundColor: colors.input,
          }}
        />
        <Copy>
          {rows.length} saved notes. Only information saved on this device is
          listed.
          {book.limited
            ? " Storage limit reached; reconnect for the complete current list."
            : ""}
        </Copy>
        {rows.slice(page * 10, page * 10 + 10).map((n) => (
          <Pressable
            key={n.id}
            accessibilityRole="button"
            accessibilityLabel={"Read saved assignment " + n.reference}
            onPress={() => setSelectedNote(n)}
            style={{ minHeight: 68 }}
          >
            <Card>
              <Title>{n.reference || "Saved assignment"}</Title>
              <Copy>
                {n.label} · last known {n.status}
              </Copy>
              <Copy>{n.address}</Copy>
              <Copy>{n.schedule}</Copy>
              <Copy>Read saved instructions →</Copy>
            </Card>
          </Pressable>
        ))}
        {selectedNote && (
          <ContextSheet
            title="Saved assignment instructions"
            onClose={() => setSelectedNote(null)}
          >
            <Title>{selectedNote.reference}</Title>
            <Copy>Read only · saved {when(selectedNote.savedAt)} WAT</Copy>
            <Copy>
              {selectedNote.label} · last known {selectedNote.status}
            </Copy>
            <Copy>{selectedNote.schedule}</Copy>
            <Copy>{selectedNote.address}</Copy>
            <Copy>Saved contact: {selectedNote.contact || "Not saved"}</Copy>
            <Copy>
              {selectedNote.details || "No additional saved instructions."}
            </Copy>
            <Copy>
              Reconnect before starting or completing work. Cached notes cannot
              confirm the current assignment.
            </Copy>
          </ContextSheet>
        )}
        {!rows.length && (
          <Copy>
            No matching saved notes. Connect once to save your assigned work.
          </Copy>
        )}
        {rows.length > 10 && (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Button
                label="Previous notes"
                secondary
                disabled={page === 0}
                onPress={() => setPage((p) => p - 1)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label="Next notes"
                secondary
                disabled={(page + 1) * 10 >= rows.length}
                onPress={() => setPage((p) => p + 1)}
              />
            </View>
          </View>
        )}
        <Title>
          Saved drafts and evidence (
          {recordsLoaded ? records.length : "unavailable"})
        </Title>
        <Copy>
          Encrypted records stay on this device until the original server
          receipt confirms them. Holding a draft keeps its original values and
          operation identity.
        </Copy>
        {records.slice(recordPage * 10, recordPage * 10 + 10).map((e) => (
          <Card key={e.id}>
            <Copy>
              {book.notes.find((n) => e.tripId.endsWith(":" + n.id))
                ?.reference ?? "Earlier assignment"}{" "}
              · {e.kind === "photo" ? "Photograph" : "Saved request"} ·{" "}
              {when(e.recordedAt)} WAT · {e.syncState ?? "Pending Sync"}
            </Copy>
            <Button
              label="Review saved record"
              secondary
              disabled={busy}
              onPress={() =>
                action(async () => {
                  setSelected(await readFieldEvent(book.identity.userId, e.id));
                })
              }
            />
          </Card>
        ))}
        {records.length > 10 && (
          <View style={{ flexDirection: "row", gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Button
                label="Previous saved records"
                secondary
                disabled={recordPage === 0}
                onPress={() => setRecordPage((p) => p - 1)}
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                label="Next saved records"
                secondary
                disabled={(recordPage + 1) * 10 >= records.length}
                onPress={() => setRecordPage((p) => p + 1)}
              />
            </View>
          </View>
        )}
        {api && (
          <Button
            label="Check and sync saved records"
            disabled={busy}
            onPress={() =>
              action(async () => {
                const r =
                  book.identity.role === "driver"
                    ? await syncDriverFieldQueue(
                        book.identity.userId,
                        (a, d) => fieldReadDeadline(api(a, d)),
                        photoUploader(origin, token),
                      )
                    : await syncTechnicianFieldQueue(
                        book.identity.userId,
                        (a, d) => fieldReadDeadline(api(a, d)),
                        photoUploader(origin, token),
                      );
                await reload();
                setSelected(null);
                setMessage(
                  r.conflicts[0] ??
                    `${r.sent} original record(s) confirmed. No new work authority granted.`,
                );
              })
            }
          />
        )}
        {selected && review && (
          <ContextSheet
            title="Review saved record"
            onClose={() => setSelected(null)}
          >
            <Copy>
              {book.notes.find((n) => selected.tripId.endsWith(":" + n.id))
                ?.reference ?? "Earlier assignment retained for review"}
            </Copy>
            <Copy>
              {review.action} · recorded {when(selected.recordedAt)} WAT
            </Copy>
            {review.values.map((v) => (
              <Copy key={v}>{v}</Copy>
            ))}
            {review.photo && (
              <Image
                source={{ uri: review.photo }}
                accessibilityLabel="Encrypted saved field photograph"
                style={{ height: 240, width: "100%" }}
                resizeMode="contain"
              />
            )}
            <Copy>{message}</Copy>
            <Copy>
              Passwords, verification codes and payment credentials are hidden.
              Review does not approve work or confirm delivery.
            </Copy>
            <Button
              label="Keep for office review"
              disabled={busy}
              onPress={() =>
                action(async () => {
                  await setFieldReview(book.identity.userId, selected.id, true);
                  await reload();
                  setMessage(
                    "Held for office review. Original evidence retained and automatic replay paused.",
                  );
                })
              }
            />
            {api && (
              <>
                <Button
                  label="Check original server receipt"
                  secondary
                  disabled={busy}
                  onPress={() => action(() => check())}
                />
                <Button
                  label="Resume after assignment check"
                  secondary
                  disabled={busy}
                  onPress={() => action(() => check(true))}
                />
              </>
            )}
          </ContextSheet>
        )}
      </ScrollView>
    </Canvas>
  );
}
export function FieldOfflineBoundary({
  user,
  api,
  origin,
  token,
  children,
}: {
  user: any;
  api: CustomerAPI;
  origin: string;
  token: string | null;
  children: (api: CustomerAPI, tools: React.ReactNode) => React.ReactNode;
}) {
  const currentOrigin = useRef(origin);
  currentOrigin.current = origin;
  const currentToken = useRef(token);
  currentToken.current = token;
  const latest = useRef(api);
  latest.current = api;
  const [book, setBook] = useState<OfflineBook | null>(null),
    [open, setOpen] = useState(false),
    [offline, setOffline] = useState(false),
    [notice, setNotice] = useState("");
  const live = useRef(true);
  const wrapped = useMemo<CustomerAPI>(
    () => async (a, d) => {
      try {
        const controller = d === undefined ? new AbortController() : null;
        const pending = controller
          ? (
              latest.current as (
                a: string,
                d?: any,
                session?: string | null,
                signal?: AbortSignal,
              ) => Promise<any>
            )(a, d, token, controller.signal)
          : latest.current(a, d);
        const r = await (controller
          ? fieldReadDeadline(pending, 10000, () => controller.abort())
          : pending);
        if (
          live.current &&
          token &&
          currentToken.current === token &&
          currentOrigin.current === origin &&
          d === undefined
        ) {
          await fieldOfflineStore
            .capture(origin, token, a, d, r)
            .catch(() =>
              setNotice(
                "Offline notes could not be updated. Online work remains available.",
              ),
            );
          if (
            /^(orders|bookings|driver.snapshot|technician.snapshot|technician.jobs)(\?|$)/.test(
              a,
            )
          )
            setOffline(false);
        }
        return r;
      } catch (e: any) {
        if ([401, 403].includes(e.status)) {
          if (token)
            await fieldOfflineStore.forget(origin, token).catch(() => {});
          if (
            live.current &&
            currentToken.current === token &&
            currentOrigin.current === origin
          ) {
            setBook(null);
            setOpen(false);
          }
        } else if (!e.status || e.status >= 500) setOffline(true);
        throw e;
      }
    },
    [origin, token, user.id],
  );
  const refreshInFlight = useRef<Promise<void> | null>(null);
  function refresh(): Promise<void> {
    if (refreshInFlight.current) return refreshInFlight.current;
    const p = refreshWork().finally(() => {
      if (refreshInFlight.current === p) refreshInFlight.current = null;
    });
    refreshInFlight.current = p;
    return p;
  }
  async function refreshWork() {
    if (!token) return;
    const me = await wrapped("me");
    if (
      !live.current ||
      currentToken.current !== token ||
      currentOrigin.current !== origin
    )
      return;
    const remembered = await fieldOfflineStore.remember(origin, token, me);
    if (!remembered)
      throw Error(
        "Saved notes require the current field-session server version. Online work remains available.",
      );
    if (
      !live.current ||
      currentToken.current !== token ||
      currentOrigin.current !== origin
    )
      return;
    if (user.role === "driver") await wrapped("orders?active=1");
    else
      for (let p = 1; p <= 10; p++) {
        const r = await wrapped("technician.jobs?filter=active&page=" + p);
        for (const row of r.rows ?? [])
          await wrapped("bookings?id=" + encodeURIComponent(row.id));
        if (!r.hasMore) break;
      }
    if (live.current) {
      setBook(await fieldOfflineStore.load(origin, token));
      setOffline(false);
      setNotice(
        "Saved notes refreshed. Current work remains controlled by the server.",
      );
    }
  }
  useEffect(() => {
    live.current = true;
    refresh().catch((e: any) => {
      if (live.current)
        setNotice(
          e.message ??
            "Saved notes unavailable; online work remains available.",
        );
    });
    return () => {
      live.current = false;
    };
  }, [origin, token, user.id]);
  async function show() {
    if (!token) return;
    try {
      setBook(await fieldOfflineStore.load(origin, token));
      setOpen(true);
    } catch (e: any) {
      setNotice(e.message);
    }
  }
  const tools = (
    <View style={{ paddingHorizontal: 16, paddingTop: 8, gap: 6 }}>
      {offline && (
        <Copy>
          Connection unavailable. Saved notes are read only; drafts remain
          encrypted.
        </Copy>
      )}
      {!!notice && <Copy>{notice}</Copy>}
      <Button label="Saved notes and drafts" secondary onPress={show} />
    </View>
  );
  return (
    <View style={{ flex: 1 }}>
      {children(wrapped, tools)}
      {open && (
        <ContextSheet
          title="Saved notes and drafts"
          onClose={() => setOpen(false)}
        >
          {book ? (
            <FieldOfflineNotes
              embedded
              book={book}
              origin={origin}
              token={token!}
              api={wrapped}
              onReconnect={refresh}
              onClose={() => setOpen(false)}
            />
          ) : (
            <>
              <Copy>
                No saved notes for this verified session. Connect to save your
                assigned work. Existing encrypted drafts have not been removed.
              </Copy>
              <Button
                label="Refresh saved notes"
                onPress={() =>
                  refresh()
                    .then(show)
                    .catch((e: any) => setNotice(e.message))
                }
              />
            </>
          )}
        </ContextSheet>
      )}
    </View>
  );
}
