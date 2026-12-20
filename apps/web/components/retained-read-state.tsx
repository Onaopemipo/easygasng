"use client";
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type Dispatch, type ReactNode, type SetStateAction } from 'react';
import { createRetainedReadStore, retainedReadStore, retainedResultCurrent } from './retained-read-store';
const publicCatalogueStore = createRetainedReadStore();
const ReadScope = createContext<string | null>(null);
export function retainedActorIdentity(user: any, allowed?: readonly string[] | null) {
  return JSON.stringify([user?.id ?? "public", user?.role ?? "guest", user?.branchId ?? null, user?.privilege_overrides ?? null, allowed ?? []]);
}
export function RetainedReadScope({ identity, route, children }: { identity: string; route: string; children: ReactNode }) {
  useEffect(() => {
    const changed = (event: StorageEvent) => {
      if (event.key === 'easygas.auth.changed' || event.key === null) {
        retainedReadStore.clear();
        window.location.reload();
      }
    };
    window.addEventListener('storage', changed);
    const restored = (event: PageTransitionEvent) => { if (event.persisted) { retainedReadStore.clear(); window.location.reload(); } };
    window.addEventListener('pageshow', restored);
    return () => { window.removeEventListener('storage', changed); window.removeEventListener('pageshow', restored); };
  }, []);
  return <ReadScope.Provider key={identity} value={JSON.stringify([identity, route])}>{children}</ReadScope.Provider>;
}
const serverGeneration = () => 0;
export function useRetainedReadState<T>(resource: string, initial: T | (() => T), sanitize?: (value: T) => T, explicitScope?: string): [T, Dispatch<SetStateAction<T>>] {
  const context = useContext(ReadScope), scope = explicitScope ?? context;
  const publicRead = explicitScope === "public-catalogue" || explicitScope === "public-read";
  const cache = publicRead ? publicCatalogueStore : retainedReadStore;
  const observedGeneration = useSyncExternalStore(cache.subscribe, cache.generation, serverGeneration);
  const generation = scope ? observedGeneration : 0;
  const key = JSON.stringify([scope, resource, generation]);
  const initialValue = () => typeof initial === 'function' ? (initial as () => T)() : initial;
  const read = () => scope && typeof window !== 'undefined' ? cache.read<T>(key) : undefined;
  const [state, update] = useState(() => ({ key, value: read() ?? initialValue() }));
  const setValue = useCallback<Dispatch<SetStateAction<T>>>((next) => {
    if (scope && generation !== cache.generation()) return;
    update(prior => {
      if (scope && generation !== cache.generation()) return prior;
      const previous = prior.key === key ? prior.value : read() ?? initialValue();
      const value = typeof next === 'function' ? (next as (previous: T) => T)(previous) : next;
      if (scope && !publicRead && !retainedResultCurrent(value)) return prior;
      if (scope && typeof window !== 'undefined') {
        if (value == null) cache.remove(key);
        else cache.write(key, sanitize ? sanitize(value) : value, { generation: cache.generation(), revision: cache.revision() });
      }
      return { key, value };
    });
  }, [key, scope, generation, sanitize, cache, publicRead]);
  return [state.key === key ? state.value : read() ?? initialValue(), setValue];
}
let hydrated = false;
export function hasRetainedClient() { return typeof window !== 'undefined' && hydrated; }
export function markRetainedClientReady() { hydrated = true; }
