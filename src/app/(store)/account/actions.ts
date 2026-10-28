"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { normalisePhone } from "@/lib/orders";
import { authClient, currentUser } from "@/lib/supabase/auth";

export type ActionState = { ok: boolean; message: string } | null;

/** After a phone sign-in or phone verification: attach guest orders placed with that number. */
export async function claimOrdersAction(): Promise<number> {
  const db = await authClient();
  if (!db) return 0;
  const { data } = await db.rpc("claim_guest_orders");
  if (data) revalidatePath("/account");
  return (data as number) ?? 0;
}

export async function signOutAction() {
  const db = await authClient();
  await db?.auth.signOut();
  redirect("/");
}

export async function saveNameAction(_prev: ActionState, form: FormData): Promise<ActionState> {
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return { ok: false, message: "Please sign in again." };
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  if (name.length < 2) return { ok: false, message: "Please enter your name." };
  const { error } = await db.from("profiles").update({ full_name: name }).eq("id", user.id);
  if (error) return { ok: false, message: "Couldn't save. Please try again." };
  revalidatePath("/account");
  return { ok: true, message: "Saved." };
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
  const user = await currentUser();
  const db = await authClient();
  if (!user || !db) return { ok: false, message: "Please sign in again." };
  const a = readAddress(form);
  if (a.name.length < 2) return { ok: false, message: "Please add a name." };
  if (!a.phone) return { ok: false, message: "Enter a 10-digit mobile number." };
  if (a.address.length < 8) return { ok: false, message: "Please add house number, street and area." };
  if (!/^\d{6}$/.test(a.pincode)) return { ok: false, message: "Enter a 6-digit pincode." };

  const id = String(form.get("id") ?? "");
  let savedId = id;
  if (id) {
    const { error } = await db.from("addresses").update(a).eq("id", id);
    if (error) return { ok: false, message: "Couldn't save the address." };
  } else {
    const { data, error } = await db.from("addresses").insert({ ...a, user_id: user.id }).select("id").single();
    if (error) return { ok: false, message: error.message.includes("address_limit") ? "You can keep up to 5 addresses." : "Couldn't save the address." };
    savedId = data.id;
  }
  // The first address, or one ticked as default, becomes the default.
  const { count } = await db.from("addresses").select("id", { count: "exact", head: true }).eq("is_default", true);
  if (form.get("default") === "on" || !count) await db.rpc("set_default_address", { p_id: savedId });
  revalidatePath("/account");
  return { ok: true, message: "Address saved." };
}

export async function deleteAddressAction(id: string) {
  const db = await authClient();
  await db?.from("addresses").delete().eq("id", id);
  revalidatePath("/account");
}

export async function setDefaultAddressAction(id: string) {
  const db = await authClient();
  await db?.rpc("set_default_address", { p_id: id });
  revalidatePath("/account");
}
