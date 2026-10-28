"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import type { PackSize } from "@/lib/types";

export type OilMeta = { slug: string; colour: string; te: string; key: string };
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
      <canvas ref={canvas} aria-label={`3D view of the ${label}; drag to turn`} hidden={state === "photo" || state === "failed"} style={{ opacity: state === "3d" ? 1 : 0, transition: "opacity .5s" }} />
      {state !== "3d" && children}
      {state === "3d" && <span className="hint">Drag to turn</span>}
      {can3d && state !== "3d" && (
        <button className="view3d" type="button" onClick={start} disabled={state === "loading" || state === "failed"}>
          {state === "loading" ? "Loading 3D…" : state === "failed" ? "3D not available" : "View in 3D"}
        </button>
      )}
    </div>
  );
}
