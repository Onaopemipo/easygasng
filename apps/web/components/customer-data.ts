"use client";
import { useRetainedReadState } from "./retained-read-state";
import { useEffect, useState } from "react";
import { api } from "./ui";
export function useCustomerResource(action: string, identity: string) {
  const key = JSON.stringify([action, identity]);
  const [state, setState] = useRetainedReadState<{
    key: string;
    data: any;
    error: string;
    loading: boolean;
  }>("customer:" + key, { key, data: null, error: "", loading: true });
  const [version, setVersion] = useState(0);
  const [failure, setFailure] = useState({ key, error: "" });
  useEffect(() => {
    const controller = new AbortController();
    let live = true;
    setFailure({ key, error: "" });
    setState(previous => ({ key, data: previous.key === key ? previous.data : null, error: "", loading: true }));
    const timeout = setTimeout(() => controller.abort(), 12000);
    api(action, undefined, { signal: controller.signal })
      .then((data) => {
        if (live && !controller.signal.aborted)
          setState({ key, data, error: "", loading: false });
      })
      .catch((e) => {
        if (live) {
          setFailure({ key, error: e.name === "AbortError" ? "This request took too long. Please retry." : e.message });
          setState(previous => ({
            key,
            data: [401, 403, 404].includes(e.status) ? null : previous.key === key ? previous.data : null,
            error:
              e.name === "AbortError"
                ? "This request took too long. Please retry."
                : e.message,
            loading: false,
          }));
        }
      })
      .finally(() => clearTimeout(timeout));
    return () => {
      live = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [action, key, version]);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const refresh = () => {
      clearTimeout(timer);
      timer = setTimeout(() => setVersion((v) => v + 1), 300);
    };
    const poll = action.includes("widget=navigation")
      ? setInterval(() => {
          if (!document.hidden) refresh();
        }, 30000)
      : null;
    window.addEventListener("easygas:committed", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      clearTimeout(timer);
      if (poll) clearInterval(poll);
      window.removeEventListener("easygas:committed", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [action]);
  const current = state.key === key ? state : { data: null, error: "", loading: true };
  return { ...current, error: failure.key === key ? failure.error : "", loading: current.loading && current.data === null && !(failure.key === key && failure.error), retry: () => setVersion((v) => v + 1) };
}
