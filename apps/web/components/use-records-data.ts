"use client";
import { useRetainedReadState } from "./retained-read-state";
import { useEffect, useState } from "react";
import { api } from "./ui";
export function useRecordsData(action: string | null, refresh = 0, scope = "") {
  const key = JSON.stringify([action, scope]);
  const [state, setState] = useRetainedReadState<{ key: string; data: any; error: string }>(
    "records:" + key, { key, data: null, error: "" },
  );
  const [attempt, retry] = useState(0);
  const [failure, setFailure] = useState({ key, error: "" });
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    setFailure({ key, error: "" });
    setState(previous => ({ key, data: action ? previous.key === key ? previous.data : null : [], error: "" }));
    if (action)
      api(action, undefined, { signal: controller.signal })
        .then((data) => {
          if (active) setState({ key, data, error: "" });
        })
        .catch((error) => {
          if (active) { setFailure({ key, error: error.message }); setState(previous => ({ key, data: [401, 403, 404].includes(error.status) ? null : previous.key === key ? previous.data : null, error: "" })); }
        });
    return () => {
      active = false;
      controller.abort();
    };
  }, [key, refresh, attempt]);
  return {
    data: state.key === key ? state.data : null,
    error: failure.key === key ? failure.error : "",
    retry: () => retry((n) => n + 1),
  };
}
