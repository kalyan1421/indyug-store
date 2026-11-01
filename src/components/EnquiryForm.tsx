"use client";

import { useState } from "react";
import { SITE } from "@/lib/brand";
import { waLink } from "@/lib/format";
import { saveLeadAction } from "@/app/[lang]/(store)/actions";
import { track } from "@/lib/analytics";
import { useLang } from "@/components/LangProvider";
import { common } from "@/i18n/common";

export type EnquiryField = { name: string; label: string; type?: string; required?: boolean; placeholder?: string; inputMode?: "numeric" | "tel" };

/** Builds a WhatsApp message from the form so the enquiry goes straight to INDYUG. Saved to leads in M5. */
export function EnquiryForm({ kind, title, fields }: { kind: string; title: string; fields: EnquiryField[] }) {
  const [sent, setSent] = useState(false);
  const t = common[useLang()];
  return (
    <form
      className="form-grid two card"
      style={{ padding: 24 }}
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const lines = [...fields.map((f) => [f.label, data.get(f.name)] as const), [t.message, data.get("message")] as const]
          .filter(([, v]) => String(v ?? "").trim())
          .map(([k, v]) => `${k}: ${String(v).trim()}`);
        window.open(waLink(SITE.whatsapp, `Hi INDYUG, ${title}\n${lines.join("\n")}`), "_blank", "noopener");
        // Also keep it in the admin Leads list, so nothing depends on one WhatsApp chat.
        saveLeadAction({
          kind: kind === "grow" ? "franchise" : kind,
          name: String(data.get("name") ?? ""),
          phone: String(data.get("phone") ?? ""),
          message: lines.join("\n"),
          website: String(data.get("website") ?? ""),
        }).catch(() => {});
        track("generate_lead", { lead_source: kind === "grow" ? "franchise" : kind });
        setSent(true);
      }}
    >
      {fields.map((f) => (
        <div className="field" key={f.name}>
          <label htmlFor={`${kind}-${f.name}`}>{f.label}</label>
          <input
            id={`${kind}-${f.name}`}
            name={f.name}
            type={f.type ?? "text"}
            required={f.required}
            placeholder={f.placeholder}
            inputMode={f.inputMode}
            autoComplete={f.name === "name" ? "name" : f.name === "phone" ? "tel" : undefined}
          />
        </div>
      ))}
      <input type="text" name="website" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />
      <div className="field full">
        <label htmlFor={`${kind}-msg`}>{t.anythingElse}</label>
        <textarea id={`${kind}-msg`} name="message" />
      </div>
      {sent && <p className="notice ok full">{t.sent}</p>}
      <div className="full">
        <button className="btn btn-primary" type="submit">
          {t.sendEnquiry}
        </button>
        <p className="muted" style={{ fontSize: 14, marginTop: 8 }}>
          {t.enquiryNote}
        </p>
      </div>
    </form>
  );
}
