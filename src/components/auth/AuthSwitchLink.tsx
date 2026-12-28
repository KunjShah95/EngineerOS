"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/**
 * Link between login and register that keeps `?next=`, so someone who chose
 * a plan on the pricing page and then switches forms still ends up at
 * checkout instead of on the home screen.
 */
export function AuthSwitchLink({
  to,
  className,
  children,
}: {
  to: "/login" | "/register";
  className?: string;
  children: React.ReactNode;
}) {
  const [href, setHref] = useState<string>(to);
  useEffect(() => {
    const next = new URLSearchParams(window.location.search).get("next");
    // Reading the URL has to wait for the browser.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (next) setHref(`${to}?next=${encodeURIComponent(next)}`);
  }, [to]);
  return (
    <Link href={href} className={className}>
      {children}
    </Link>
  );
}
