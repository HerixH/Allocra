"use client";

import { useState } from "react";

export function CompanyMark({
  symbol,
  name,
  iconUrl,
  size = "md",
}: {
  symbol: string;
  name: string;
  iconUrl?: string;
  size?: "sm" | "md";
}) {
  const [failed, setFailed] = useState(false);
  const letter = (name || symbol).replace(/[^A-Za-z]/g, "").slice(0, 1).toUpperCase() || "?";

  const proxied = iconUrl ? `/api/icon?src=${encodeURIComponent(iconUrl)}` : "";

  if (!proxied || failed) {
    return <span className={`logo logo-${size} logo-fallback`} aria-hidden="true">{letter}</span>;
  }

  return (
    <img
      className={`logo logo-${size}`}
      src={proxied}
      alt=""
      width={size === "sm" ? 20 : 28}
      height={size === "sm" ? 20 : 28}
      onError={() => setFailed(true)}
    />
  );
}
