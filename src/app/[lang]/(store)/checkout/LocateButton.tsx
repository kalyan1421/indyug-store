"use client";

import { useState } from "react";
import { useLang } from "@/components/LangProvider";
import { checkout } from "@/i18n/checkout";
import type { Pin } from "@/lib/geo";

export type Located = { pin: Pin; address: string; pincode: string | null; nearHyderabad: boolean; accuracy: number };

/** "Use my current location": asks the browser for the position only when tapped, then looks up the street. */
export function LocateButton({ onLocated }: { onLocated: (l: Located) => void }) {
  const [state, setState] = useState<"idle" | "locating" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);
  const lang = useLang();
  const t = checkout[lang];

  function locate() {
    if (!("geolocation" in navigator)) {
      setState("error");
      setMessage(t.noGeo);
      return;
    }
    setState("locating");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          // the API service (Render) answers this; NEXT_PUBLIC_API_URL is its address
          const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL ?? ""}/geocode?lat=${coords.latitude}&lng=${coords.longitude}`);
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          onLocated({ pin: data.pin, address: data.address, pincode: data.pincode, nearHyderabad: data.nearHyderabad, accuracy: Math.round(coords.accuracy) });
          setState("idle");
        } catch (e) {
          setState("error");
          // the geocode API answers in English, so Telugu pages show their own message
          setMessage(lang === "en" && e instanceof Error && e.message ? e.message : t.lookupFail);
        }
      },
      (err) => {
        setState("error");
        setMessage(
          err.code === err.PERMISSION_DENIED ? t.locDenied : t.locFailed,
        );
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 60000 },
    );
  }

  return (
    <div className="locate">
      <button className="btn btn-ghost" type="button" onClick={locate} disabled={state === "locating"}>
        <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
          <circle cx="12" cy="12" r="3.5" />
          <path d="M12 2v3M12 19v3M2 12h3M19 12h3" />
          <circle cx="12" cy="12" r="7.5" />
        </svg>
        {state === "locating" ? t.finding : t.useLocation}
      </button>
      {message && (
        <small className="err" role="alert">
          {message}
        </small>
      )}
    </div>
  );
}
