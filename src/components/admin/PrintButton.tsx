"use client";

export function PrintButton({ label = "Print packing slip" }: { label?: string }) {
  return (
    <button className="btn btn-ghost adm-btn" type="button" onClick={() => print()}>
      {label}
    </button>
  );
}
