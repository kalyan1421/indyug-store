"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendWelcomeEmail } from "@/lib/email.server";
import { account } from "@/i18n/account";
import { isLocale, localize } from "@/lib/i18n";
import { normalisePhone } from "@/lib/orders";
import { authClient, currentUser } from "@/lib/supabase/auth";

export type ActionState = { ok: boolean; message: string } | null;

// Forms send a hidden `lang` field so messages come back in the page language.
const textFor = (form?: FormData | null) => {
  const l = form?.get("lang");
  return account[isLocale(l) ? l : "en"];
};
// The account page renders per request; refresh it in both languages.
const refreshAccount = () => revalidatePath("/[lang]/account", "page");

/** Store forms send `lang` so the shopper lands on the home page in their language; the admin sends none. */
export async function signOutAction(form?: FormData) {
  const db = await authClient();
  await db?.auth.signOut();
  const l = form?.get("lang");
  redirect(localize("/", isLocale(l) ? l : "en"));
}

export async function saveNameAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const t = textFor(form);
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return { ok: false, message: t.signInAgain };
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return { ok: false, message: t.enterName };
  const { error } = await db.from("profiles").update({ full_name: name }).eq("id", user.id);
  if (error) return { ok: false, message: t.couldntSave };
  refreshAccount();
  return { ok: true, message: t.saved };
}

function readAddress(form: FormData) {
  const s = (k: string, max: number) => String(form.get(k) ?? "").trim().slice(0, max);
  return {
    label: s("label", 30) || "Home",
    name: s("name", 80),
    phone: normalisePhone(s("phone", 20)),
    address: s("address", 300),
    landmark: s("landmark", 120) || null,
    pincode: s("pincode", 6),
  };
}

export async function saveAddressAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const t = textFor(form);
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return { ok: false, message: t.signInAgain };
  const a = readAddress(form);
  if (a.name.length < 2) return { ok: false, message: t.addName };
  if (!a.phone) return { ok: false, message: t.tenDigit };
  if (a.address.length < 8) return { ok: false, message: t.addAddressLine };
  if (!/^\d{6}$/.test(a.pincode)) return { ok: false, message: t.sixDigitPin };

  const id = String(form.get("id") ?? "");
  let savedId = id;
  if (id) {
    const { error } = await db.from("addresses").update(a).eq("id", id);
    if (error) return { ok: false, message: t.couldntSaveAddress };
  } else {
    const { data, error } = await db.from("addresses").insert({ ...a, user_id: user.id }).select("id").single();
    if (error) return { ok: false, message: error.message.includes("address_limit") ? t.addressLimit : t.couldntSaveAddress };
    savedId = data.id;
  }
  // The first address, or one ticked as default, becomes the default.
  const { count } = await db.from("addresses").select("id", { count: "exact", head: true }).eq("is_default", true);
  if (form.get("default") === "on" || !count) await db.rpc("set_default_address", { p_id: savedId });
  refreshAccount();
  return { ok: true, message: t.addressSaved };
}

export async function deleteAddressAction(id: string) {
  const db = await authClient();
  await db?.from("addresses").delete().eq("id", id);
  refreshAccount();
}

export async function setDefaultAddressAction(id: string) {
  const db = await authClient();
  await db?.rpc("set_default_address", { p_id: id });
  refreshAccount();
}

/** After an email/password sign-in or sign-up in the browser: first-time welcome email and offer consent. */
export async function afterPasswordSignInAction(lang: string, offers?: boolean) {
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return;
  if (offers) await db.rpc("set_marketing_opt_in", { p_on: true });
  after(() => sendWelcomeEmail(user.id, user.email ?? undefined, isLocale(lang) ? lang : "en"));
}

/** Offer emails on/off (checkout box and account page). */
export async function setMarketingAction(on: boolean): Promise<boolean> {
  const db = await authClient();
  if (!db || !(await currentUser())) return false;
  const { error } = await db.rpc("set_marketing_opt_in", { p_on: on });
  refreshAccount();
  return !error;
}
