"use client";

import { startTransition, useActionState, useState, useTransition } from "react";
import { useLang } from "@/components/LangProvider";
import { account, passwordAuth } from "@/i18n/account";
import { deleteAddressAction, saveAddressAction, saveNameAction, setDefaultAddressAction, setMarketingAction, type ActionState } from "./actions";

export type Address = {
  id: string;
  label: string;
  name: string;
  phone: string;
  address: string;
  landmark: string | null;
  pincode: string;
  is_default: boolean;
};

export function NameForm({ name }: { name: string }) {
  const lang = useLang();
  const t = account[lang];
  const [state, action, pending] = useActionState<ActionState, FormData>(saveNameAction, null);
  return (
    <form className="checker acct-name" style={{ margin: 0, flexWrap: "wrap" }} onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}>
      <label htmlFor="acc-name" style={{ flexBasis: "100%", fontWeight: 700 }}>
        {t.name}
      </label>
      <input type="hidden" name="lang" value={lang} />
      <input id="acc-name" name="name" defaultValue={name} autoComplete="name" required />
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        {t.save}
      </button>
      {state && (
        <p className={`check-result ${state.ok ? "ok" : "no"}`} role="status" style={{ flexBasis: "100%", margin: 0 }}>
          {state.message}
        </p>
      )}
    </form>
  );
}

/** Offer and update emails on/off. Saved as soon as it is ticked. */
export function OffersToggle({ on }: { on: boolean }) {
  const t = passwordAuth[useLang()];
  const [checked, setChecked] = useState(on);
  const [pending, start] = useTransition();
  return (
    <label style={{ display: "flex", gap: 8, alignItems: "flex-start", fontSize: 15 }}>
      <input
        type="checkbox"
        checked={checked}
        disabled={pending}
        onChange={(e) => {
          const next = e.target.checked;
          setChecked(next);
          start(async () => {
            if (!(await setMarketingAction(next))) setChecked(!next);
          });
        }}
      />
      <span>{t.offers}</span>
    </label>
  );
}

export function AddressBook({ addresses, defaultName, defaultPhone }: { addresses: Address[]; defaultName: string; defaultPhone: string }) {
  const t = account[useLang()];
  const [editing, setEditing] = useState<Address | "new" | null>(addresses.length ? null : "new");
  const [pending, start] = useTransition();
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {addresses.map((a) => (
        <div className={`addr${a.is_default ? " is-default" : ""}`} key={a.id}>
          <div className="addr-top">
            <b>{a.label}</b>
            {a.is_default && <span className="addr-tag">{t.defaultTag}</span>}
          </div>
          <span>
            {a.name}, {a.address}
            {a.landmark && t.near(a.landmark)}, {a.pincode}
          </span>
          <span className="muted">{a.phone.replace(/^\+91/, "")}</span>
          <div className="addr-actions">
            <button className="link-btn" type="button" onClick={() => setEditing(a)}>
              {t.edit}
            </button>
            {!a.is_default && (
              <button className="link-btn" type="button" disabled={pending} onClick={() => start(() => setDefaultAddressAction(a.id))}>
                {t.makeDefault}
              </button>
            )}
            <button
              className="link-btn"
              type="button"
              disabled={pending}
              onClick={() => confirm(t.confirmDelete(a.label)) && start(() => deleteAddressAction(a.id))}
            >
              {t.delete}
            </button>
          </div>
        </div>
      ))}
      {editing ? (
        <AddressForm
          key={editing === "new" ? "new" : editing.id}
          address={editing === "new" ? null : editing}
          defaultName={defaultName}
          defaultPhone={defaultPhone}
          onDone={() => setEditing(null)}
        />
      ) : (
        addresses.length < 5 && (
          <button className="addr-add" type="button" onClick={() => setEditing("new")}>
            + {t.addAddress}
          </button>
        )
      )}
    </div>
  );
}

function AddressForm({ address, defaultName, defaultPhone, onDone }: { address: Address | null; defaultName: string; defaultPhone: string; onDone: () => void }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(async (prev, form) => {
    const r = await saveAddressAction(prev, form);
    if (r?.ok) onDone();
    return r;
  }, null);
  const a = address;
  const lang = useLang();
  const t = account[lang];
  return (
    <form className="form-grid two addr-form" onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <input type="hidden" name="lang" value={lang} />
      <div className="field">
        <label htmlFor="ad-label">{t.label}</label>
        <input id="ad-label" name="label" defaultValue={a?.label ?? t.home} maxLength={30} />
      </div>
      <div className="field">
        <label htmlFor="ad-name">{t.name}</label>
        <input id="ad-name" name="name" defaultValue={a?.name ?? defaultName} autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="ad-phone">{t.mobile}</label>
        <input id="ad-phone" name="phone" type="tel" defaultValue={(a?.phone ?? defaultPhone).replace(/^\+91/, "")} autoComplete="tel" required />
      </div>
      <div className="field">
        <label htmlFor="ad-pin">{t.pincode}</label>
        <input id="ad-pin" name="pincode" inputMode="numeric" maxLength={6} defaultValue={a?.pincode} autoComplete="postal-code" required />
      </div>
      <div className="field full">
        <label htmlFor="ad-addr">{t.houseStreet}</label>
        <textarea id="ad-addr" name="address" defaultValue={a?.address} autoComplete="street-address" required />
      </div>
      <div className="field full">
        <label htmlFor="ad-landmark">{t.landmark}</label>
        <input id="ad-landmark" name="landmark" defaultValue={a?.landmark ?? ""} />
      </div>
      {!a && (
        <label className="full" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" name="default" /> {t.useDefault}
        </label>
      )}
      {state && !state.ok && (
        <p className="notice err full" role="alert" style={{ margin: 0 }}>
          {state.message}
        </p>
      )}
      <div className="full" style={{ display: "flex", gap: 12 }}>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? t.saving : t.saveAddress}
        </button>
        <button className="btn btn-ghost" type="button" onClick={onDone}>
          {t.cancel}
        </button>
      </div>
    </form>
  );
}
