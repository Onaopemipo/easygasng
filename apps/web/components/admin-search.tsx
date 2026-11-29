"use client";
import { useEffect, useId, useRef, useState } from "react";
import Link from "./workspace-link";
import { Search, X } from "lucide-react";
import "./master-search.css";
type Hit = {
  branch_id?: string;
  id: string;
  type: string;
  label: string;
  detail: string;
  href: string;
};
type Results = { results: Hit[]; shortcuts?: Hit[]; mayHaveMore: boolean };
export default function AdminSearch({ identity }: { identity: string }) {
  const [q, setQ] = useState(""),
    [page, setPage] = useState(1),
    [open, setOpen] = useState(false),
    [retry, setRetry] = useState(0),
    [active, setActive] = useState(0);
  const [read, setRead] = useState<{
    key: string;
    data?: Results;
    error?: string;
  } | null>(null);
  const previousIdentity = useRef(identity);
  const region = useRef<HTMLDivElement>(null),
    input = useRef<HTMLInputElement>(null),
    id = useId(),
    term = q.trim(),
    key = JSON.stringify([identity, term, page, retry]);
  const current = read?.key === key ? read : null,
    eligible = term.length >= 2,
    busy = eligible && !current;
  const hits: Hit[] = current?.data
    ? [
        ...(page === 1 ? (current.data.shortcuts ?? []) : []),
        ...current.data.results,
      ]
    : [];
  useEffect(() => {
    if (previousIdentity.current === identity) return;
    previousIdentity.current = identity;
    setQ("");
    setPage(1);
    setRead(null);
    setOpen(false);
    setActive(0);
  }, [identity]);
  useEffect(() => {
    const focus = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        input.current?.focus();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", focus);
    return () => window.removeEventListener("keydown", focus);
  }, []);
  useEffect(() => {
    setActive(0);
    const controller = new AbortController();
    if (!eligible) {
      setRead(null);
      return () => controller.abort();
    }
    let deadline: ReturnType<typeof setTimeout> | undefined;
    const timer = setTimeout(async () => {
      deadline = setTimeout(() => {
        controller.abort();
        setRead({ key, error: "Search took too long. Retry search." });
      }, 12000);
      try {
        const response = await fetch(
          "/api/admin.search?" +
            new URLSearchParams({ q: term, page: String(page) }),
          { signal: controller.signal, cache: "no-store" },
        );
        const data = await response.json();
        if (!response.ok)
          throw Error(
            response.status === 401
              ? "Your session has expired. Sign in again."
              : response.status === 403
                ? "Search is unavailable for your current access."
                : response.status === 429
                  ? "Search is busy. Wait a moment, then retry."
                  : typeof data.error === "string"
                    ? data.error
                    : "Search unavailable. Please retry.",
          );
        if (!Array.isArray(data.results))
          throw Error("Search unavailable. Please retry.");
        if (!controller.signal.aborted) setRead({ key, data });
      } catch (e: any) {
        if (!controller.signal.aborted)
          setRead({
            key,
            error: e.message || "Search unavailable. Please retry.",
          });
      } finally {
        clearTimeout(deadline);
      }
    }, 300);
    return () => {
      clearTimeout(timer);
      clearTimeout(deadline);
      controller.abort();
    };
  }, [key, eligible, term, page]);
  useEffect(() => {
    if (open && hits[active])
      region.current
        ?.querySelector<HTMLElement>('[id="' + id + "-hit-" + active + '"]')
        ?.scrollIntoView?.({ block: "nearest" });
  }, [active, key, open, hits.length]);
  return (
    <div
      className="ac-global-search"
      ref={region}
      onBlur={(e) => {
        if (!region.current?.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          e.preventDefault();
          input.current?.focus();
          setOpen(false);
          setActive(0);
        } else if (
          e.target === input.current &&
          open &&
          hits.length &&
          ["ArrowDown", "ArrowUp"].includes(e.key)
        ) {
          e.preventDefault();
          setActive(
            (n) =>
              (n + (e.key === "ArrowDown" ? 1 : -1) + hits.length) %
              hits.length,
          );
        } else if (
          e.key === "Enter" &&
          e.target === input.current &&
          open &&
          hits.length
        ) {
          e.preventDefault();
          region.current
            ?.querySelector<HTMLAnchorElement>(
              '[id="' + id + "-hit-" + active + '"]',
            )
            ?.click();
        }
      }}
    >
      <Search size={20} aria-hidden="true" />
      <input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Search permitted business records"
        aria-autocomplete="list"
        aria-expanded={open}
        aria-controls={id + "-results"}
        aria-activedescendant={
          open && hits[active] ? id + "-hit-" + active : undefined
        }
        placeholder="Search name, order, customer ID or phone…"
        maxLength={80}
        value={q}
        onFocus={() => {
          setOpen(true);
          if (eligible) setRetry((n) => n + 1);
        }}
        onChange={(e) => {
          setQ(e.target.value);
          setPage(1);
          setActive(0);
          setOpen(true);
        }}
      />
      {q ? (
        <button
          type="button"
          aria-label="Clear workspace search"
          onClick={() => {
            setQ("");
            setPage(1);
            setRead(null);
            input.current?.focus();
          }}
        >
          <X size={18} />
        </button>
      ) : (
        <kbd className="master-search-shortcut" aria-hidden="true">
          ⌘ K
        </kbd>
      )}
      {open && (
        <section
          className="ac-search-results master-search-results"
          aria-label="Search results"
        >
          {!eligible ? (
            <p className="master-search-help">
              Find an order, customer, team member, product, cylinder or
              service. Enter a name, reference, email or phone number. Try
              “start day” or “gas price” for a shortcut.
            </p>
          ) : (
            <>
              <p role="status" aria-live="polite">
                {busy
                  ? "Searching…"
                  : (current?.error ??
                    (hits.length
                      ? `${current?.data?.results.length ?? 0} matching records${current?.data?.shortcuts?.length ? " and workspace shortcuts" : ""}`
                      : "No matching records in your permitted branches."))}
              </p>
              {current?.error && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => setRetry((n) => n + 1)}
                >
                  Retry search
                </button>
              )}
            </>
          )}
          <div
            id={id + "-results"}
            role="listbox"
            aria-label="Matching records and pages"
            aria-busy={busy}
          >
            {hits.map((r, i) => (
              <Link
                role="option"
                aria-selected={i === active}
                id={id + "-hit-" + i}
                key={r.type + ":" + r.id + ":" + (r.branch_id ?? "")}
                href={r.href}
                className={i === active ? "master-search-active" : undefined}
                onMouseMove={() => setActive(i)}
                onClick={() => setOpen(false)}
              >
                <span className="master-search-kind">{r.type}</span>
                <span className="master-search-label">
                  {r.label}
                  <small>{r.detail}</small>
                </span>
                <span aria-hidden="true">→</span>
              </Link>
            ))}
          </div>
          {current?.data && (page > 1 || current.data.mayHaveMore) && (
            <div className="ac-pagination">
              <button
                type="button"
                disabled={page === 1 || busy}
                onClick={() => setPage((n) => n - 1)}
              >
                Previous
              </button>
              <span>Page {page}</span>
              <button
                type="button"
                disabled={!current.data.mayHaveMore || busy || page >= 20}
                onClick={() => setPage((n) => n + 1)}
              >
                More results
              </button>
            </div>
          )}
          {eligible && !busy && !current?.error && !hits.length && (
            <p className="master-search-help">
              Try fewer words, the last part of an order reference, or customer:
              followed by a name.
            </p>
          )}
        </section>
      )}
    </div>
  );
}
