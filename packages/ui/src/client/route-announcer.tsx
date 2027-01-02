"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/**
 * Announces the new page title after a client-side navigation.
 *
 * Screen readers only hear a route change if something in the live region
 * changes, and the document title is only updated once the new route has
 * committed — hence the short delay before announcing.
 */
export function RouteAnnouncer() {
  const pathname = usePathname();
  const entryPath = useRef(pathname);
  const [message, setMessage] = useState("");
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (!mounted || pathname === entryPath.current) return;
    const id = setTimeout(() => setMessage(document.title), 150);
    return () => clearTimeout(id);
  }, [mounted, pathname]);

  if (!mounted) return null;

  return (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  );
}
