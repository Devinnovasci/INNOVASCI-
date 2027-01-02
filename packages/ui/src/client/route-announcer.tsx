"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

/**
 * Announces the new page title after a client-side navigation.
 *
 * Screen readers only hear a route change if something in the live region
 * changes, and the document title is only updated once the new route has
 * committed — hence the short delay before announcing.
 */
export function RouteAnnouncer() {
  const pathname = usePathname();
  const [message, setMessage] = useState("");

  useEffect(() => {
    const id = setTimeout(() => setMessage(document.title), 150);
    return () => clearTimeout(id);
  }, [pathname]);

  return (
    <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
      {message}
    </p>
  );
}
