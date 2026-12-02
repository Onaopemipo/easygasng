/** Coordinate reads for one authorised scope. No business or monetary values are calculated here. */
export type OverviewSnapshot = {
  data: any;
  finance: any | null;
  pendingApprovals: number | null;
  relatedErrors: string[];
  staleFinance: boolean;
};
export async function readOverviewSnapshot(
  read: (action: string) => Promise<any>,
  input: { role: string; query: string; dashboardQuery: string; previous?: OverviewSnapshot },
): Promise<OverviewSnapshot> {
  const data = await read("admin.dashboard?" + input.dashboardQuery);
  const snapshot: OverviewSnapshot = { data, finance: null, pendingApprovals: null, relatedErrors: [], staleFinance: false };
  if (input.role !== "owner") return snapshot;
  const allowed = new Set(data.allowed);
  const optional = async (action: string, apply: (value: any) => void, kind: string) => {
    try { apply(await read(action)); }
    catch (failure: any) {
      // Never retain protected values after revocation or session expiry.
      if ([401, 403].includes(failure.status) || failure.name === "AbortError") throw failure;
      snapshot.relatedErrors.push(kind);
      if (kind === "finance" && input.previous?.finance) {
        snapshot.finance = input.previous.finance;
        snapshot.staleFinance = true;
      }
    }
  };
  const reads: Promise<void>[] = [];
  if (allowed.has("finance") || allowed.has("inventory"))
    reads.push(optional("business.snapshot?" + input.query, value => { snapshot.finance = value; }, "finance"));
  if (allowed.has("approvals")) {
    const query = new URLSearchParams(input.query);
    const approvals = new URLSearchParams({ view: "paged", filter: "pending", ...(query.has("branchId") ? { branchId: query.get("branchId")! } : {}) });
    reads.push(optional("approvals?" + approvals, value => { snapshot.pendingApprovals = value.total; }, "approvals"));
  }
  await Promise.all(reads);
  return snapshot;
}
