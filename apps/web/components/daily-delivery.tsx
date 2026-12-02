"use client";
import { RefreshCw, MoreHorizontal } from "lucide-react";
import React, { useEffect, useId, useRef, useState } from "react";
import { api, Notice, Modal, useModalClose } from "./ui";
function CancelDayForm({ disabled }: { disabled: boolean }) {
  const close = useModalClose();
  return (
    <button
      type="button"
      className="button secondary"
      disabled={disabled}
      onClick={() => void close?.()}
    >
      Cancel
    </button>
  );
}
export default function DailyDelivery({
  user,
  branch,
  onChange,
  refreshToken,
  order,
}: {
  user: any;
  branch: string;
  onChange: () => void;
  refreshToken?: string;
  order?: any;
}) {
  const [loaded, setData] = useState<any>(null),
    [vehicleId, setVehicleId] = useState(""),
    [loadedOptions, setOptions] = useState<any>(null),
    [readError, setReadError] = useState(""),
    [optionsError, setOptionsError] = useState(""),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [revision, setRevision] = useState(0),
    [mode, setMode] = useState(""),
    [dirty, setDirty] = useState(false);
  function openMode(next: string) {
    setError("");
    setDirty(false);
    setMode(next);
  }
  const pending = useRef(false),
    operation = useRef({ signature: "", key: "" });
  const capacityNoticeId = useId();
  const selectedBranch = branch || user.branch_id || user.branchId || "lagos";
  const scope = [selectedBranch, user.id, user.role].join(":");
  const data = loaded?.scope === scope ? loaded.data : null;
  useEffect(() => {
    setError("");
    setMessage("");
    setMode("");
    setDirty(false);
    setReadError("");
    setOptionsError("");
    setVehicleId("");
  }, [scope]);
  const options = loadedOptions?.scope === scope ? loadedOptions.data : null;
  const cannotWrite = Boolean(readError || optionsError);
  useEffect(() => {
    let live = true;
    api("daily.summary?branch=" + encodeURIComponent(selectedBranch))
      .then((d) => {
        if (live) {
          setData({ scope, data: d });
          setReadError("");
        }
      })
      .catch((e) => {
        if (live) setReadError(e.message);
      });
    return () => {
      live = false;
    };
  }, [scope, revision, refreshToken]);
  useEffect(() => {
    let live = true;
    api("dispatch.vehicle.options?branch=" + encodeURIComponent(selectedBranch))
      .then((o) => {
        if (live) {
          setOptions({ scope, data: o });
          setOptionsError("");
        }
      })
      .catch((e) => {
        if (live) setOptionsError(e.message);
      });
    return () => {
      live = false;
    };
  }, [scope, revision]);
  const run = data?.runs?.find((r: any) => r.state === "active"),
    last = data?.runs?.[0];
  const drivers =
      options?.drivers?.filter((d: any) => d.branch_id === selectedBranch) ??
      [],
    vehicles =
      options?.vehicles?.filter((v: any) => v.branch_id === selectedBranch) ??
      [];
  const expectedGrams = run
    ? Number(run.opening_grams) +
      Number(run.added_grams) -
      Number(run.supplied_grams)
    : 0;
  const expected = expectedGrams / 1000;
  const capacityGrams = Number(run?.capacity_grams);
  const remainingGrams =
    run &&
    Number.isSafeInteger(capacityGrams) &&
    capacityGrams > 0 &&
    Number.isSafeInteger(expectedGrams) &&
    expectedGrams >= 0
      ? capacityGrams - expectedGrams
      : null;
  const canAddGas = remainingGrams !== null && remainingGrams > 0;
  const additionalKg = canAddGas ? remainingGrams! / 1000 : 0;
  const capacityMessage =
    remainingGrams === null
      ? "Vehicle capacity is unavailable. Refresh day records before adding gas."
      : remainingGrams < 0
        ? "Recorded gas exceeds this vehicle’s approved capacity. Ask an Admin to review the gas records and approved vehicle capacity before adding gas."
        : "No remaining vehicle capacity. The recorded gas is already at this vehicle’s approved limit. An Admin can review the approved capacity in Vehicles after closing the day, ending its trip and reconciling stock.";
  const selectedVehicle =
    vehicles.find((v: any) => v.id === vehicleId) ??
    (vehicles.length === 1 ? vehicles[0] : null);
  const attachOrder = Boolean(
    run && order && !order.daily_run && order.status === "assigned" && !mode,
  );
  const orderKg =
    (order?.gas_lines ?? []).reduce(
      (n: number, g: any) => n + Number(g.grams),
      0,
    ) / 1000;
  const availableKg = run
    ? expected -
      Number(run.committed_grams) / 1000 +
      Number(run.queued_grams ?? 0) / 1000
    : 0;
  async function assignToday() {
    if (pending.current || !run || !order) return;
    const input = {
      orderId: order.id,
      runId: run.id,
      version: Number(order.tracking_version),
    };
    const signature = JSON.stringify(["dispatch.assignToday", input]);
    if (operation.current.signature !== signature)
      operation.current = { signature, key: crypto.randomUUID() };
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const result = await api("dispatch.assignToday", {
        ...input,
        operationKey: operation.current.key,
      });
      setMessage(result.message);
      setRevision((x) => x + 1);
      onChange();
    } catch (err: any) {
      setError(err.message);
      setRevision((x) => x + 1);
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (pending.current) return;
    const form = e.currentTarget,
      f = new FormData(form),
      action = run
        ? mode === "add"
          ? "daily.add"
          : "daily.close"
        : "daily.start";
    const input: any = run
      ? {
          runId: run.id,
          version: Number(run.version),
          kg: Number(f.get("kg")),
          reason: String(f.get("reason") || ""),
          ...(action === "daily.close"
            ? {
                carryForward: f.get("carryForward") === "on",
                endOdometer: Number(f.get("odometer")),
              }
            : {}),
        }
      : {
          driverId: f.get("driver"),
          vehicleId: f.get("vehicle"),
          openingKg: Number(f.get("kg")),
          startOdometer: Number(f.get("odometer")),
          scaleReference: String(f.get("scale") || ""),
        };
    if (
      action === "daily.add" &&
      (!canAddGas ||
        !Number.isFinite(input.kg) ||
        input.kg <= 0 ||
        input.kg > additionalKg)
    ) {
      setError(
        !canAddGas
          ? capacityMessage
          : `Enter a positive gas weight up to ${additionalKg} kg. Refresh day records if the figures changed.`,
      );
      return;
    }
    if (!run) {
      const chosen = vehicles.find((v: any) => v.id === input.vehicleId);
      if (!chosen || input.openingKg > Number(chosen.capacity_grams) / 1000) {
        setError(
          chosen
            ? `${chosen.label} has a saved gas capacity of ${Number(chosen.capacity_grams) / 1000} kg. Your opening weight is ${input.openingKg} kg. Choose a vehicle with sufficient approved capacity; keep the actual measured weight.`
            : "Choose an available LPG-suitable vehicle.",
        );
        return;
      }
    }
    const signature = JSON.stringify([action, input]);
    if (operation.current.signature !== signature)
      operation.current = { signature, key: crypto.randomUUID() };
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      await api("reauth", { password: String(f.get("password")) });
      const result = await api(action, {
        ...input,
        operationKey: operation.current.key,
      });
      setMessage(result.message);
      setDirty(false);
      setMode("");
      setRevision((x) => x + 1);
      onChange();
    } catch (err: any) {
      setError(err.message);
    } finally {
      const p = form.elements.namedItem("password") as HTMLInputElement;
      if (p) p.value = "";
      setBusy(false);
      pending.current = false;
    }
  }
  return (
    <section
      className="dispatch-day-card"
      aria-label="Today’s delivery day"
      data-submit-pending={busy ? "true" : undefined}
    >
      <header className="day-overview-heading">
        <div>
          <span className="dispatch-eyebrow">TODAY’S VEHICLE</span>
          <h2>{run ? run.label : "Delivery day"}</h2>
          <p>
            {run
              ? run.driver_name
              : "Set the driver and opening gas weight before assigning orders."}
          </p>
        </div>
        <div className="day-heading-actions">
          {user.role === "owner" && (
            <a className="button secondary" href="/admin/vehicles">
              Manage vehicles
            </a>
          )}
          <span className={"day-state " + (run ? "open" : "")}>
            {run ? "Day open" : "Not started"}
          </span>
          <button
            className="day-icon-button"
            type="button"
            aria-label="Refresh day records"
            title="Refresh day records"
            disabled={busy}
            onClick={() => setRevision((x) => x + 1)}
          >
            <RefreshCw size={16} aria-hidden="true" />
          </button>
          {run ? (
            <>
              <button
                className="button secondary"
                disabled={busy || cannotWrite || !data.enabled || !canAddGas}
                aria-describedby={!canAddGas ? capacityNoticeId : undefined}
                title={!canAddGas ? capacityMessage : undefined}
                onClick={() => openMode("add")}
              >
                Add gas
              </button>
              <details className="day-action-menu">
                <summary
                  aria-label="Manage delivery day"
                  title="Manage delivery day"
                >
                  <MoreHorizontal size={18} aria-hidden="true" />
                </summary>
                <div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open");
                      openMode("summary");
                    }}
                  >
                    Gas breakdown
                  </button>
                  <button
                    type="button"
                    disabled={busy || cannotWrite}
                    onClick={(e) => {
                      e.currentTarget
                        .closest("details")
                        ?.removeAttribute("open");
                      openMode("close");
                    }}
                  >
                    Close delivery day
                  </button>
                </div>
              </details>
            </>
          ) : (
            data && (
              <button
                className="button"
                disabled={busy || cannotWrite || !options || !data.enabled}
                onClick={() => openMode("start")}
              >
                Start day
              </button>
            )
          )}
        </div>
      </header>
      {message && <Notice message={message} />}
      {!mode && error && <Notice type="error" message={error} />}
      {readError && <Notice type="error" message={readError} />}
      {optionsError && <Notice type="error" message={optionsError} />}
      {run && !canAddGas && (
        <div id={capacityNoticeId} role="status">
          <Notice message={capacityMessage} />
        </div>
      )}
      {!data && !readError && !optionsError && (
        <p role="status">Loading today’s vehicle and gas…</p>
      )}
      {(readError || optionsError) && (
        <button
          className="button secondary"
          onClick={() => setRevision((x) => x + 1)}
        >
          Try again
        </button>
      )}
      {run && (
        <dl className="day-gas-summary">
          {[
            [
              "Available to assign",
              expected - Number(run.committed_grams) / 1000,
            ],
            ["Reserved for orders", Number(run.committed_grams) / 1000],
            ["Supplied today", Number(run.supplied_grams) / 1000],
          ].map(([label, kg]) => (
            <div key={String(label)}>
              <dt>{label}</dt>
              <dd>
                {kg}
                <span> kg</span>
              </dd>
            </div>
          ))}
        </dl>
      )}
      {!run && last?.state === "closed" && (
        <p className="day-last-closed">
          Last day reconciled · {Number(last.closing_grams) / 1000} kg remaining
          · Difference {Number(last.variance_grams) / 1000} kg
        </p>
      )}
      {mode === "summary" && run && (
        <Modal
          title="Gas breakdown"
          className="daily-day-dialog"
          onClose={() => setMode("")}
        >
          <p>Gas-only weights for {run.label}.</p>
          <dl className="day-weight-breakdown">
            {[
              ["Opening gas", Number(run.opening_grams) / 1000],
              ["Added gas", Number(run.added_grams) / 1000],
              ["Gas supplied", Number(run.supplied_grams) / 1000],
              ["Expected on vehicle", expected],
              ["Reserved for orders", Number(run.committed_grams) / 1000],
              [
                "Available to assign",
                expected - Number(run.committed_grams) / 1000,
              ],
            ].map(([label, kg]) => (
              <div key={String(label)}>
                <dt>{label}</dt>
                <dd>{kg} kg</dd>
              </div>
            ))}
          </dl>
          <CancelDayForm disabled={false} />
        </Modal>
      )}
      {run && order && !order.daily_run && order.status === "assigned" && (
        <Notice
          message={
            order.driver_id !== run.driver_id
              ? "This order has a different driver. Reassign it to today’s driver to use this vehicle."
              : `${order.reference} needs ${orderKg} kg. ${availableKg} kg is available for assignment on today’s vehicle. Unassigned queued orders keep their ordinary branch reservations.`
          }
        />
      )}
      {run &&
        order &&
        !order.daily_run &&
        order.status === "out_for_delivery" && (
          <Notice message="This delivery already started before daily setup. Contact Dispatch to resolve the existing physical handover; do not create a second load." />
        )}
      {attachOrder && (
        <section className="stack" aria-label="Assign today’s driver">
          <p>
            Assigning this order reserves its {orderKg} kg on today’s vehicle in
            the same step. The driver can then accept and start delivery.
          </p>
          <button
            className="button"
            type="button"
            disabled={
              busy || cannotWrite || !data.enabled || availableKg < orderKg
            }
            onClick={() => void assignToday()}
          >
            {busy
              ? "Assigning and reserving gas…"
              : order.driver_id !== run.driver_id
                ? "Reassign to today’s driver"
                : "Continue with today’s driver"}
          </button>
          {availableKg < orderKg && (
            <Notice
              type="error"
              message={
                canAddGas
                  ? `Today’s vehicle needs ${Math.round((orderKg - availableKg) * 1000) / 1000} kg more available gas. Record an actual additional load using Add gas, then try again.`
                  : capacityMessage
              }
            />
          )}
          {!data.enabled && (
            <Notice message="Field operations are awaiting release approval." />
          )}
        </section>
      )}
      {data && options && mode && mode !== "summary" && (
        <Modal
          title={
            !run
              ? "Start delivery day"
              : mode === "add"
                ? "Add gas to vehicle"
                : "Close delivery day"
          }
          className="daily-day-dialog"
          busy={busy}
          onClose={() => {
            setMode("");
            setError("");
            setDirty(false);
          }}
        >
          <form
            key={`${run?.id ?? "start"}:${mode}`}
            onSubmit={submit}
            className="stack day-operation-form"
            data-unsaved={dirty ? "true" : undefined}
            onChangeCapture={() => setDirty(true)}
          >
            {error && <Notice type="error" message={error} />}
            {readError && <Notice type="error" message={readError} />}
            {optionsError && <Notice type="error" message={optionsError} />}
            {mode === "add" && !canAddGas && (
              <Notice message={capacityMessage} />
            )}
            {!run && (
              <p>
                Use the actual gas-only weight loaded. Starting the day also
                marks the selected driver on duty. Location tracking stays off.
              </p>
            )}
            <fieldset
              disabled={
                busy ||
                cannotWrite ||
                !data.enabled ||
                (mode === "add" && !canAddGas)
              }
              className="stack"
            >
              {!run && (
                <>
                  <label>
                    Driver
                    <select
                      name="driver"
                      required
                      defaultValue={drivers.length === 1 ? drivers[0].id : ""}
                    >
                      <option value="">Choose driver</option>
                      {drivers.map((d: any) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    Vehicle
                    <select
                      name="vehicle"
                      required
                      value={selectedVehicle?.id ?? ""}
                      onChange={(e) => setVehicleId(e.target.value)}
                    >
                      <option value="">Choose vehicle</option>
                      {vehicles.map((v: any) => (
                        <option key={v.id} value={v.id}>
                          {v.label} · {Number(v.capacity_grams) / 1000} kg gas
                          capacity
                        </option>
                      ))}
                    </select>
                  </label>
                  {selectedVehicle && (
                    <p>
                      Saved gas capacity:{" "}
                      <strong>
                        {Number(selectedVehicle.capacity_grams) / 1000} kg
                      </strong>
                      . Enter gas only, excluding the vehicle and tank weight.
                      Choose a vehicle with sufficient approved capacity.
                    </p>
                  )}
                  {!vehicles.length && (
                    <Notice message="No LPG-suitable vehicle is registered in this branch. An Admin must register the actual vehicle and its approved gas capacity in Fleet & trips." />
                  )}
                </>
              )}
              {
                <label>
                  {!run
                    ? "Opening gas-only weight (kg)"
                    : mode === "add"
                      ? "Additional gas loaded (kg)"
                      : "Measured remaining gas-only weight (kg)"}
                  <input
                    name="kg"
                    type="number"
                    min={!run || mode === "add" ? "0.001" : "0"}
                    step="0.001"
                    max={
                      !run && selectedVehicle
                        ? Number(selectedVehicle.capacity_grams) / 1000
                        : run?.capacity_grams
                          ? mode === "add"
                            ? canAddGas
                              ? additionalKg
                              : undefined
                            : Number(run.capacity_grams) / 1000
                          : undefined
                    }
                    required
                  />
                </label>
              }
              {run && mode === "add" && canAddGas && (
                <p className="day-field-help">
                  {canAddGas
                    ? `Up to ${additionalKg} kg can be added within this vehicle’s ${capacityGrams / 1000} kg capacity. Record the actual gas loaded, in kilograms.`
                    : capacityMessage}
                </p>
              )}
              {run && mode === "close" && (
                <>
                  <p>
                    Expected remaining: <strong>{expected} kg</strong>. The
                    measured difference is retained. An Admin can confirm a
                    difference once with an explanation.
                  </p>
                  <label data-field-type="checkbox">
                    <input name="carryForward" type="checkbox" />
                    Carry forward orders that have not been filled
                  </label>
                  <label>
                    Explanation if weights differ
                    <textarea name="reason" maxLength={1000} />
                  </label>
                </>
              )}
              {(!run || mode === "close") && (
                <label>
                  {run ? "Ending" : "Starting"} odometer (km)
                  <input
                    name="odometer"
                    type="number"
                    min="0"
                    step="0.1"
                    required
                  />
                </label>
              )}
              {!run && (
                <details>
                  <summary>Scale reference (optional)</summary>
                  <label>
                    Scale reference
                    <input name="scale" maxLength={100} />
                  </label>
                </details>
              )}
              <label>
                Your password
                <input
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                />
              </label>
              <div className="day-form-actions">
                <CancelDayForm disabled={busy} />
                <button
                  className="button"
                  disabled={mode === "add" && !canAddGas}
                >
                  {busy
                    ? "Saving…"
                    : !run
                      ? "Start day"
                      : mode === "add"
                        ? "Record additional gas"
                        : "Confirm and close day"}
                </button>
              </div>
            </fieldset>
            {!data.enabled && (
              <Notice message="Field operations are awaiting release approval." />
            )}
          </form>
        </Modal>
      )}
    </section>
  );
}
