"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "@/components/LangProvider";
import type { PackSize } from "@/lib/types";

export type OilMeta = { slug: string; colour: string; te: string; key: string };
// Telugu is a draft awaiting native review.
const TEXT = {
  en: { canvas: (label: string) => `3D view of the ${label}; drag to turn`, drag: "Drag to turn", loading: "Loading 3D…", failed: "3D not available", view: "View in 3D", photo: "Back to photo" },
  te: { canvas: (label: string) => `${label} 3D వ్యూ; తిప్పడానికి లాగండి`, drag: "తిప్పడానికి లాగండి", loading: "3D లోడ్ అవుతోంది…", failed: "3D అందుబాటులో లేదు", view: "3Dలో చూడండి", photo: "ఫొటో చూడండి" },
};

type Controller = { setSize: (s: PackSize) => Promise<void>; slosh: (n?: number) => void; dispose: () => void };

/** Studio photo first; the three.js viewer downloads only when the shopper asks for it. */
export function PackViewer({
  slug,
  size,
  oils,
  pressedOn,
  sloshKey,
  label,
  children,
}: {
  slug: string;
  size: PackSize;
  oils: OilMeta[];
  pressedOn: string | null;
  sloshKey: number;
  label: string;
  children: ReactNode; // the fallback image
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const pack = useRef<Controller | null>(null);
  const [state, setState] = useState<"photo" | "loading" | "3d" | "failed">("photo");
  const [can3d, setCan3d] = useState(false);
  const t = TEXT[useLang()];

  useEffect(() => {
    import("./capability").then((m) => setCan3d(m.canRun3D()));
    return () => pack.current?.dispose();
  }, []);

  useEffect(() => {
    pack.current?.setSize(size);
  }, [size]);

  useEffect(() => {
    if (sloshKey) pack.current?.slosh(0.35);
  }, [sloshKey]);

  async function start() {
    if (pack.current) return setState("3d"); // opened before: it kept its size while the photo was showing
    setState("loading");
    try {
      await document.fonts?.ready;
      const { mountPack } = await import("./bottle3d.js");
      pack.current = await mountPack(canvas.current!, {
        slug,
        size,
        oils,
        fillOnStart: true,
        pressedOn: () => pressedOn,
      });
      setState("3d");
    } catch {
      setState("failed");
    }
  }

  return (
    <div className={`viewer${state === "3d" ? " is-3d" : ""}`}>
      <canvas ref={canvas} aria-label={t.canvas(label)} hidden={state === "photo" || state === "failed"} style={{ opacity: state === "3d" ? 1 : 0, transition: "opacity .5s" }} />
      {state !== "3d" && children}
      {state === "3d" && <span className="hint">{t.drag}</span>}
      {can3d && (
        <button className="view3d" type="button" onClick={state === "3d" ? () => setState("photo") : start} disabled={state === "loading" || state === "failed"}>
          {state === "3d" ? t.photo : state === "loading" ? t.loading : state === "failed" ? t.failed : t.view}
        </button>
      )}
    </div>
  );
}
