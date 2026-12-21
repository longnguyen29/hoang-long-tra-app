"use client";

import { useCallback, useEffect, useRef, useState } from "react";

// A notice/toast that hides itself after `duration` ms — but only counts time the
// person can actually see it: the timer pauses while the pointer or focus is on the
// notice and while the tab is hidden, then resumes with the time that was left.
// Returns [notice, setNotice, holdProps]; spread holdProps on the notice element.
export function useTimedNotice(duration = 2400) {
  const [notice, setNoticeState] = useState("");
  const remaining = useRef(0);
  const startedAt = useRef(0);
  const timer = useRef(null);
  const held = useRef(false);

  const stop = useCallback(() => {
    if (timer.current) window.clearTimeout(timer.current);
    timer.current = null;
  }, []);

  const run = useCallback(() => {
    stop();
    if (held.current || remaining.current <= 0 || document.hidden) return;
    startedAt.current = Date.now();
    timer.current = window.setTimeout(() => {
      timer.current = null;
      remaining.current = 0;
      setNoticeState("");
    }, remaining.current);
  }, [stop]);

  const pause = useCallback(() => {
    if (!timer.current) return;
    remaining.current = Math.max(0, remaining.current - (Date.now() - startedAt.current));
    stop();
  }, [stop]);

  const setNotice = useCallback((message) => {
    stop();
    held.current = false;
    remaining.current = message ? duration : 0;
    setNoticeState(message || "");
    if (message) run();
  }, [duration, run, stop]);

  useEffect(() => {
    const onVisibility = () => (document.hidden ? pause() : run());
    document.addEventListener("visibilitychange", onVisibility);
    return () => { document.removeEventListener("visibilitychange", onVisibility); stop(); };
  }, [pause, run, stop]);

  const hold = useCallback(() => { held.current = true; pause(); }, [pause]);
  const release = useCallback(() => { held.current = false; run(); }, [run]);
  const holdProps = { onMouseEnter: hold, onMouseLeave: release, onFocus: hold, onBlur: release };

  return [notice, setNotice, holdProps];
}
