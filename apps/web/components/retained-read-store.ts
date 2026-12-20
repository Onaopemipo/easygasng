/** Read presentation snapshots only. Never an HTTP/permission/mutation cache. */
export function createRetainedReadStore({ now = Date.now, maxEntries = 128, maxBytes = 3 * 1024 * 1024, maxAge = 15 * 60_000 } = {}) {
  type Entry = { value: unknown; at: number; bytes: number; revision: number };
  const entries = new Map<string, Entry>(), listeners = new Set<() => void>();
  let generation = 0, revision = 0, bytes = 0;
  const remove = (key: string) => { const entry = entries.get(key); if (entry) bytes -= entry.bytes; entries.delete(key); };
  return {
    generation: () => generation,
    revision: () => revision,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    read<T>(key: string): T | undefined {
      const entry = entries.get(key);
      if (!entry) return undefined;
      if (now() - entry.at > maxAge) { remove(key); return undefined; }
      entries.delete(key); entries.set(key, entry);
      return structuredClone(entry.value) as T;
    },
    write(key: string, value: unknown, ticket: { generation: number; revision: number }) {
      if (ticket.generation !== generation || ticket.revision !== revision || value == null) return false;
      try {
        const copy = structuredClone(value), size = JSON.stringify(copy).length * 2;
        if (size > maxBytes) return false;
        remove(key); entries.set(key, { value: copy, at: now(), bytes: size, revision }); bytes += size;
        while (entries.size > maxEntries || bytes > maxBytes) remove(entries.keys().next().value!);
        return true;
      } catch { return false; }
    },
    remove,
    invalidate() { revision++; },
    clear() { entries.clear(); bytes = 0; generation++; revision++; listeners.forEach(listener => listener()); },
    size: () => entries.size,
  };
}
export const retainedReadStore = createRetainedReadStore();
export type ReadTicket = { generation: number; revision: number };
const observedReads = new WeakMap<object, ReadTicket>();
let sessionIdentity: string | null = null;
export const retainedReadTicket = (): ReadTicket => ({ generation: retainedReadStore.generation(), revision: retainedReadStore.revision() });
export function observeRetainedApi(action: string, body: string | undefined, result: any, status: number, ticket: ReadTicket) {
  if (typeof window === 'undefined' || ticket.generation !== retainedReadStore.generation()) return;
  const name = action.split('?')[0];
  if (status === 401 || (status === 403 && result?.code !== 'REAUTH_REQUIRED')) retainedReadStore.clear();
  if (status >= 400) return;
  if (['login', 'register', 'logout', 'driver.login', 'technician.login'].includes(name) || result?.signedOut) {
    retainedReadStore.clear(); sessionIdentity = null;
  } else if (name === 'me' && result?.verificationContext && result?.user) {
    const identity = JSON.stringify([result.verificationContext, result.user.id, result.user.role, result.user.branchId]);
    if (sessionIdentity && sessionIdentity !== identity) {
      retainedReadStore.clear();
      // Re-enter the original server actor/route gate after an unexpected session change.
      if (typeof window.location.reload === 'function') window.location.reload();
    }
    sessionIdentity = identity;
  } else if (body !== undefined && name !== 'reauth') retainedReadStore.invalidate();
  if (body === undefined && result && typeof result === 'object') observedReads.set(result, ticket);
}
/** Keep metadata outside API JSON; composite snapshots can contain several reads. */
export function retainedResultCurrent(value: unknown): boolean {
  const seen = new WeakSet<object>();
  function current(item: unknown, depth: number): boolean {
    if (!item || typeof item !== 'object' || seen.has(item) || depth > 10) return true;
    seen.add(item);
    const ticket = observedReads.get(item);
    if (ticket && (ticket.generation !== retainedReadStore.generation() || ticket.revision !== retainedReadStore.revision())) return false;
    return Object.values(item).every(child => current(child, depth + 1));
  }
  return current(value, 0);
}
