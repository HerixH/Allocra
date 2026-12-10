"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

const listeners = new Set<() => void>();

export function beginRoute() {
  listeners.forEach((notify) => notify());
}

function isAppLink(anchor: HTMLAnchorElement) {
  if (anchor.target === "_blank" || anchor.hasAttribute("download")) return false;
  const href = anchor.getAttribute("href");
  if (!href || href.startsWith("#")) return false;
  const url = new URL(anchor.href, window.location.href);
  if (url.origin !== window.location.origin) return false;
  return url.pathname !== window.location.pathname || url.search !== window.location.search;
}

export function RouteProgress() {
  const pathname = usePathname();
  const [visible, setVisible] = useState(false);
  const shownAt = useRef(0);
  const first = useRef(true);

  useEffect(() => {
    function start() {
      shownAt.current = Date.now();
      setVisible(true);
    }
    function onClick(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const anchor = (event.target as Element | null)?.closest("a");
      if (!anchor || !isAppLink(anchor)) return;
      start();
    }
    listeners.add(start);
    document.addEventListener("click", onClick, true);
    window.addEventListener("popstate", start);
    return () => {
      listeners.delete(start);
      document.removeEventListener("click", onClick, true);
      window.removeEventListener("popstate", start);
    };
  }, []);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const wait = Math.max(280, 520 - (Date.now() - shownAt.current));
    const id = window.setTimeout(() => setVisible(false), wait);
    return () => window.clearTimeout(id);
  }, [pathname]);

  useEffect(() => {
    if (!visible) return;
    const id = window.setTimeout(() => setVisible(false), 8000);
    return () => window.clearTimeout(id);
  }, [visible]);

  if (!visible) return null;
  return <div className="route-progress" role="progressbar" aria-label="Opening page" />;
}
