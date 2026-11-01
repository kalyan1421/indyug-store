"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/** While payment is being confirmed, re-read the order every 3 s for up to a minute. */
export function PendingRefresh() {
  const router = useRouter();
  useEffect(() => {
    let n = 0;
    const t = setInterval(() => {
      if (++n > 20) return clearInterval(t);
      router.refresh();
    }, 3000);
    return () => clearInterval(t);
  }, [router]);
  return null;
}
