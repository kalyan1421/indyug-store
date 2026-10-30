"use client";

import { useState } from "react";
import type { Pin } from "@/lib/geo";

export type Located = { pin: Pin; address: string; pincode: string | null; nearHyderabad: boolean; accuracy: number };

/** "Use my current location": asks the browser for the position only when tapped, then looks up the street. */
export function LocateButton({ onLocated }: { onLocated: (l: Located) => void }) {
  const [state, setState] = useState<"idle" | "locating" | "error">("idle");
  const [message, setMessage] = useState<string | null>(null);

  function locate() {
    if (!("geolocation" in navigator)) {
      setState("error");
      setMessage("This browser can't share location. Please type your address.");
      return;
    }
    setState("locating");
    setMessage(null);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const res = await fetch(`/api/geocode?lat=${coords.latitude}&lng=${coords.longitude}`);
          const data = await res.json();
          if (!res.ok) throw new Error(data.error);
          onLocated({ pin: data.pin, address: data.address, pincode: data.pincode, nearHyderabad: data.nearHyderabad, accuracy: Math.round(coords.accuracy) });
          setState("idle");
        } catch (e) {
          setState("error");
          setMessage(e instanceof Error && e.message ? e.message : "Couldn't look up that location. Please type your address.");
        }
      },
      (err) => {
        setState("error");
        setMessage(
          err.code === err.PERMISSION_DENIED
            ? "Location is blocked for this site. Allow it in your browser settings, or type your address."
            : "Couldn't get your location. Step near a window or type your address.",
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
        {state === "locating" ? "Finding you…" : "Use my current location"}
      </button>
      {message && (
        <small className="err" role="alert">
          {message}
        </small>
      )}
    </div>
  );
}
