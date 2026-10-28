"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormState } from "@/lib/admin";

/** A form bound to a server action that shows the action's success or error message inline. */
export function ActionForm({
  action,
  children,
  submit = "Save",
  className = "adm-form",
  confirm,
  inline = false,
  variant = "primary",
  resetOnSuccess = false,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  children?: ReactNode;
  submit?: string;
  className?: string;
  confirm?: string;
  inline?: boolean;
  variant?: "primary" | "ghost" | "danger";
  /** For "add new" forms: clear the fields after a successful save. */
  resetOnSuccess?: boolean;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  const form = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (resetOnSuccess && state?.ok) form.current?.reset();
  }, [state, resetOnSuccess]);
  return (
    <form
      ref={form}
      className={`${className}${inline ? " adm-inline" : ""}`}
      // Submitted by hand (not the action prop) so React doesn't clear what was typed when a save fails.
      onSubmit={(e) => {
        e.preventDefault();
        if (confirm && !window.confirm(confirm)) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      {children}
      <button className={`btn ${variant === "danger" ? "btn-ghost adm-danger" : `btn-${variant}`} adm-btn`} type="submit" disabled={pending}>
        {pending ? "Saving…" : submit}
      </button>
      {state && (
        <span className={`adm-msg ${state.ok ? "ok" : "err"}`} role={state.ok ? "status" : "alert"}>
          {state.message}
        </span>
      )}
    </form>
  );
}
