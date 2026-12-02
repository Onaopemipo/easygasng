"use client";
import React, { useEffect, useRef, useState } from "react";
import {
  Building2,
  CheckCircle2,
  ChevronRight,
  Circle,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  Truck,
  Users,
} from "lucide-react";
import styles from "./branch-setup.module.css";
import Link from "./workspace-link";
import { api, Notice } from "./ui";

export type DispatchSetupData = {
  branches: { id: string; name: string; active: boolean }[];
  branch: { id: string; name: string; active: boolean } | null;
  checkedAt: string;
  canReviewDrivers: boolean;
  canRegisterVehicle: boolean;
  canReviewRelease: boolean;
  counts: {
    drivers: number;
    availableDrivers: number;
    driversOnTrips: number;
    vehicles: number;
    approvedVehicles: number;
  } | null;
  checks: Record<string, boolean> | null;
};

export function DispatchSetupChecklist({
  data,
  loading,
  error,
  onRefresh,
  onBranch,
  onFleet,
  onAssignVehicle,
  onManageTrips,
}: {
  data: DispatchSetupData | null;
  loading: boolean;
  error: string;
  onRefresh: () => void;
  onBranch: (id: string) => void;
  onFleet: () => void;
  onAssignVehicle?: () => void;
  onManageTrips?: () => void;
}) {
  const checks = data?.checks,
    counts = data?.counts;
  const operationalKeys = [
    "activeTrips",
    "deliveryEnabled",
    "deliveryCapacity",
    "deliveryWindows",
    "coverageConfigured",
    "assignmentEnabled",
  ];
  const operations = !!checks && operationalKeys.every((key) => checks[key]);
  const ready = [
    checks?.branchActive,
    checks?.driversAvailable,
    checks?.vehiclesApproved,
    operations,
  ].filter(Boolean).length;
  const settings =
    "/admin/settings?scope=" +
    encodeURIComponent(data?.branch?.id ?? "") +
    "&category=" +
    encodeURIComponent("Delivery & Dispatch");
  const complete = !!checks && !!counts && ready === 4;
  const rows =
    checks && counts && data
      ? [
          {
            name: "Branch",
            icon: Building2,
            ready: checks.branchActive,
            body: checks.branchActive
              ? "Active fulfilment branch."
              : "This branch is inactive. Choose an active branch or ask an Admin to review it.",
            action: (
              <Link
                className={styles.rowAction}
                href="/admin/operations#branches"
              >
                Review branches
                <ChevronRight size={15} aria-hidden />
              </Link>
            ),
          },
          {
            name: "Drivers",
            icon: Users,
            ready: checks.driversAvailable,
            body: `${counts.availableDrivers} available · ${counts.drivers} registered`,
            action: data.canReviewDrivers ? (
              <Link className={styles.rowAction} href="/admin/drivers">
                {counts.drivers
                  ? "Manage drivers & availability"
                  : "Add a driver"}
                <ChevronRight size={15} aria-hidden />
              </Link>
            ) : (
              <span className={styles.permissionNote}>
                Ask an Admin to review availability.
              </span>
            ),
          },
          {
            name: "Vehicles",
            icon: Truck,
            ready: checks.vehiclesApproved,
            body: `${counts.approvedVehicles} approved for LPG · ${counts.vehicles} registered`,
            action: (
              <button
                type="button"
                className={styles.rowAction}
                onClick={onFleet}
              >
                {data.canRegisterVehicle && !counts.approvedVehicles
                  ? "Register / review vehicles"
                  : "Review vehicles & trips"}
                <ChevronRight size={15} aria-hidden />
              </button>
            ),
            detail:
              !data.canRegisterVehicle && !checks.vehiclesApproved ? (
                <p className={styles.permissionNote}>
                  Ask an Admin or a user with Manage vehicles permission to
                  register a vehicle.
                </p>
              ) : null,
          },
          {
            name: "Operational readiness",
            icon: ShieldCheck,
            ready: operations,
            body: `${counts.driversOnTrips} available drivers on active, suitable branch trips.`,
            action: (
              <button
                type="button"
                className={styles.rowAction}
                onClick={onManageTrips ?? onFleet}
              >
                Manage trips
                <ChevronRight size={15} aria-hidden />
              </button>
            ),
            detail: !operations ? (
              <>
                {!checks.assignmentEnabled && (
                  <p className={styles.releaseWarning}>
                    Assignment is disabled by release controls. Setup cannot
                    enable it.
                  </p>
                )}
                <details className={styles.requirements}>
                  <summary>
                    View missing requirements (
                    {operationalKeys.filter((key) => !checks[key]).length})
                  </summary>
                  {!checks.activeTrips && (
                    <p>
                      {onAssignVehicle
                        ? "Use Assign vehicle to driver above to select an available vehicle, or ask the driver to use Home → Start trip."
                        : "Driver: open Home → Start trip, select an approved branch vehicle and enter the starting odometer."}
                    </p>
                  )}
                  <ul>
                    {!checks.deliveryEnabled && (
                      <li>Delivery ordering is off.</li>
                    )}
                    {!checks.deliveryCapacity && (
                      <li>Set a positive delivery-window capacity.</li>
                    )}
                    {!checks.deliveryWindows && (
                      <li>Configure bookable delivery windows.</li>
                    )}
                    {!checks.coverageConfigured && (
                      <li>Record coverage for an active delivery location.</li>
                    )}
                  </ul>
                  {(!checks.deliveryEnabled ||
                    !checks.deliveryCapacity ||
                    !checks.deliveryWindows ||
                    !checks.coverageConfigured) && (
                    <Link href={settings}>
                      Review delivery settings & coverage
                    </Link>
                  )}
                  {!checks.assignmentEnabled && data.canReviewRelease && (
                    <Link href="/admin/readiness">
                      Review operational release controls
                    </Link>
                  )}
                </details>
              </>
            ) : null,
          },
        ]
      : [];
  return (
    <section
      className={styles.workspace}
      aria-label="Dispatch setup checklist"
      aria-busy={loading}
    >
      <header className={styles.header}>
        <div className={styles.heading}>
          <span className={styles.eyebrow}>DELIVERY OPERATIONS</span>
          <h2>Branch setup</h2>
          <p>Review the essentials before the delivery day.</p>
        </div>
        <div className={styles.controls}>
          {data && (
            <label>
              Setup branch
              <select
                value={data.branch?.id ?? ""}
                disabled={loading}
                onChange={(e) => onBranch(e.target.value)}
              >
                <option value="">Choose a branch</option>
                {data.branches.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                    {!b.active ? " · inactive" : ""}
                  </option>
                ))}
              </select>
            </label>
          )}
          <button
            type="button"
            className={styles.refresh}
            disabled={loading}
            onClick={onRefresh}
            aria-label="Refresh setup"
            title="Refresh setup"
          >
            <RefreshCw size={18} aria-hidden />
          </button>
          {!!data?.branch && !!checks && !!counts && onAssignVehicle && (
            <button
              type="button"
              className={styles.primaryAction}
              disabled={loading}
              onClick={onAssignVehicle}
            >
              <Truck size={17} aria-hidden />
              Assign vehicle to driver
            </button>
          )}
        </div>
      </header>
      {error && (
        <div className={styles.notice}>
          <Notice type="error" message={error} />
        </div>
      )}
      {!data && !error && (
        <div className={styles.empty} role="status">
          <Circle size={24} aria-hidden />
          <p>
            Checking branch, drivers, vehicles and operational prerequisites…
          </p>
        </div>
      )}
      {data && !data.branch && (
        <div className={styles.empty} role="status">
          <Building2 size={24} aria-hidden />
          <p>
            {data.branches.length
              ? "Select one branch above. Setup is checked per branch, not across the whole business."
              : "No authorised branch is assigned. Ask the business owner to review branch access."}
          </p>
        </div>
      )}
      {checks && counts && (
        <>
          <div className={styles.readiness}>
            <span
              className={complete ? styles.readyIcon : styles.attentionIcon}
            >
              {complete ? (
                <CheckCircle2 size={25} aria-hidden />
              ) : (
                <TriangleAlert size={25} aria-hidden />
              )}
            </span>
            <div className={styles.readinessCopy}>
              <h3>
                {complete
                  ? "Branch setup ready"
                  : "A few things need attention"}
              </h3>
              <p>{`${data?.branch?.name} · ${ready}/4 setup steps ready`}</p>
            </div>
            <div
              className={styles.progress}
              role="progressbar"
              aria-label="Branch setup progress"
              aria-valuemin={0}
              aria-valuemax={4}
              aria-valuenow={ready}
              aria-valuetext={`${ready} of 4 setup steps ready`}
            >
              {[0, 1, 2, 3].map((n) => (
                <span key={n} className={n < ready ? styles.filled : ""} />
              ))}
            </div>
          </div>
          <div className={styles.checklist}>
            {rows.map((item, i) => (
              <article className={styles.row} key={item.name}>
                <span
                  className={item.ready ? styles.rowIconReady : styles.rowIcon}
                >
                  <item.icon size={19} aria-hidden />
                </span>
                <div className={styles.rowCopy}>
                  <h3>
                    <span className={styles.stepNumber}>0{i + 1}</span>
                    {item.name}
                  </h3>
                  <p>{item.body}</p>
                  {item.detail}
                </div>
                <div className={styles.rowEnd}>
                  <span
                    className={
                      item.ready ? styles.readyBadge : styles.attentionBadge
                    }
                  >
                    {item.ready ? "Ready" : "Needs attention"}
                  </span>
                  {item.action}
                </div>
              </article>
            ))}
          </div>
        </>
      )}
      {data?.checkedAt && (
        <footer className={styles.footer}>
          <span>
            Checked{" "}
            {new Date(data.checkedAt).toLocaleTimeString("en-NG", {
              timeZone: "Africa/Lagos",
            })}{" "}
            Lagos time
          </span>
          <p>
            Setup checks do not assign orders. Payment, address coverage, stock,
            capacity and custody checks still apply to every order.
          </p>
        </footer>
      )}
    </section>
  );
}

export default function DispatchSetup({
  user,
  branch,
  onBranch,
  onFleet,
  onAssignVehicle,
  onManageTrips,
}: {
  user: any;
  branch: string;
  onBranch: (id: string) => void;
  onFleet: () => void;
  onAssignVehicle?: () => void;
  onManageTrips?: () => void;
}) {
  const scope = JSON.stringify([
    user.id,
    user.role,
    user.branchId ?? user.branch_id,
    branch,
  ]);
  const [snapshot, setSnapshot] = useState<{
    scope: string;
    data: DispatchSetupData;
  } | null>(null);
  const [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [revision, setRevision] = useState(0);
  const generation = useRef(0);
  useEffect(() => {
    const own = ++generation.current,
      controller = new AbortController();
    setLoading(true);
    setError("");
    setSnapshot(null);
    const timeout = setTimeout(() => controller.abort(), 10000);
    api("dispatch.setup?branch=" + encodeURIComponent(branch), undefined, {
      signal: controller.signal,
    })
      .then((data) => {
        if (own === generation.current && !controller.signal.aborted)
          setSnapshot({ scope, data });
      })
      .catch((e) => {
        if (own === generation.current)
          setError(
            controller.signal.aborted
              ? "Setup check timed out. Refresh setup to try again."
              : e.message,
          );
      })
      .finally(() => {
        clearTimeout(timeout);
        if (own === generation.current) setLoading(false);
      });
    return () => {
      generation.current++;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [scope, branch, revision]);
  return (
    <DispatchSetupChecklist
      data={snapshot?.scope === scope ? snapshot.data : null}
      error={error}
      loading={loading}
      onRefresh={() => setRevision((n) => n + 1)}
      onBranch={onBranch}
      onFleet={onFleet}
      onAssignVehicle={onAssignVehicle}
      onManageTrips={onManageTrips}
    />
  );
}
