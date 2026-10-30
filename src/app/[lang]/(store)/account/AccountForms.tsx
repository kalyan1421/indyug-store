"use client";

import { useRouter } from "next/navigation";
import { startTransition, useActionState, useState, useTransition } from "react";
import { PhoneOtp } from "@/components/auth/PhoneOtp";
import { claimOrdersAction, deleteAddressAction, saveAddressAction, saveNameAction, setDefaultAddressAction, type ActionState } from "./actions";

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
  const [state, action, pending] = useActionState<ActionState, FormData>(saveNameAction, null);
  return (
    <form className="checker" style={{ margin: 0, flexWrap: "wrap" }} onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}>
      <label htmlFor="acc-name" style={{ flexBasis: "100%", fontWeight: 700 }}>
        Name
      </label>
      <input id="acc-name" name="name" defaultValue={name} autoComplete="name" required />
      <button className="btn btn-ghost" type="submit" disabled={pending}>
        Save
      </button>
      {state && (
        <p className={`check-result ${state.ok ? "ok" : "no"}`} role="status" style={{ flexBasis: "100%", margin: 0 }}>
          {state.message}
        </p>
      )}
    </form>
  );
}

export function AddPhone() {
  const router = useRouter();
  const [claimed, setClaimed] = useState<number | null>(null);
  if (claimed !== null)
    return (
      <p className="notice ok">
        Mobile verified.{claimed ? ` ${claimed} past ${claimed === 1 ? "order" : "orders"} added to your account.` : ""}
      </p>
    );
  return (
    <PhoneOtp
      mode="add"
      onVerified={async () => {
        setClaimed(await claimOrdersAction());
        router.refresh();
      }}
    />
  );
}

export function AddressBook({ addresses, defaultName, defaultPhone }: { addresses: Address[]; defaultName: string; defaultPhone: string }) {
  const [editing, setEditing] = useState<Address | "new" | null>(addresses.length ? null : "new");
  const [pending, start] = useTransition();
  return (
    <div style={{ display: "grid", gap: 12 }}>
      {addresses.map((a) => (
        <div className="addr" key={a.id}>
          <b>
            {a.label}
            {a.is_default && <span className="muted"> · default</span>}
          </b>
          <span>
            {a.name}, {a.address}
            {a.landmark && `, near ${a.landmark}`}, {a.pincode}
          </span>
          <span className="muted">{a.phone.replace(/^\+91/, "")}</span>
          <div className="addr-actions">
            <button className="link-btn" type="button" onClick={() => setEditing(a)}>
              Edit
            </button>
            {!a.is_default && (
              <button className="link-btn" type="button" disabled={pending} onClick={() => start(() => setDefaultAddressAction(a.id))}>
                Make default
              </button>
            )}
            <button
              className="link-btn"
              type="button"
              disabled={pending}
              onClick={() => confirm(`Delete the ${a.label} address?`) && start(() => deleteAddressAction(a.id))}
            >
              Delete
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
          <button className="btn btn-ghost" type="button" onClick={() => setEditing("new")}>
            Add an address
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
  return (
    <form className="form-grid two" onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => action(data));
      }}>
      {a && <input type="hidden" name="id" value={a.id} />}
      <div className="field">
        <label htmlFor="ad-label">Label</label>
        <input id="ad-label" name="label" defaultValue={a?.label ?? "Home"} maxLength={30} />
      </div>
      <div className="field">
        <label htmlFor="ad-name">Name</label>
        <input id="ad-name" name="name" defaultValue={a?.name ?? defaultName} autoComplete="name" required />
      </div>
      <div className="field">
        <label htmlFor="ad-phone">Mobile</label>
        <input id="ad-phone" name="phone" type="tel" defaultValue={(a?.phone ?? defaultPhone).replace(/^\+91/, "")} autoComplete="tel" required />
      </div>
      <div className="field">
        <label htmlFor="ad-pin">Pincode</label>
        <input id="ad-pin" name="pincode" inputMode="numeric" maxLength={6} defaultValue={a?.pincode} autoComplete="postal-code" required />
      </div>
      <div className="field full">
        <label htmlFor="ad-addr">House, street and area</label>
        <textarea id="ad-addr" name="address" defaultValue={a?.address} autoComplete="street-address" required />
      </div>
      <div className="field full">
        <label htmlFor="ad-landmark">Landmark (optional)</label>
        <input id="ad-landmark" name="landmark" defaultValue={a?.landmark ?? ""} />
      </div>
      {!a && (
        <label className="full" style={{ display: "flex", gap: 8, alignItems: "center" }}>
          <input type="checkbox" name="default" /> Use this address by default
        </label>
      )}
      {state && !state.ok && (
        <p className="notice err full" role="alert" style={{ margin: 0 }}>
          {state.message}
        </p>
      )}
      <div className="full" style={{ display: "flex", gap: 12 }}>
        <button className="btn btn-primary" type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save address"}
        </button>
        <button className="btn btn-ghost" type="button" onClick={onDone}>
          Cancel
        </button>
      </div>
    </form>
  );
}
