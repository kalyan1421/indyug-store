"use server";

import { revalidatePath } from "next/cache";
import { fail, ok, requireTeam, type FormState } from "@/lib/admin";
import { marketingRecipients, sendBroadcast } from "@/lib/email.server";
import { serviceClient } from "@/lib/supabase/server";

const str = (f: FormData, k: string, max: number) => String(f.get(k) ?? "").trim().slice(0, max);

/** Offer / update email: a test to the owner's own address, or to every customer who opted in. Owner only. */
export async function sendOfferEmail(_p: FormState, f: FormData): Promise<FormState> {
  const { user } = await requireTeam(["owner"]);
  const subject = str(f, "subject", 150);
  const body = str(f, "body", 20000);
  const ctaLabel = str(f, "cta_label", 40) || null;
  const ctaUrl = str(f, "cta_url", 500) || null;
  const to = str(f, "to", 10);
  if (!subject || !body) return fail("Add a subject and the message.");
  if ((ctaLabel && !ctaUrl) || (!ctaLabel && ctaUrl)) return fail("A button needs both a label and a link.");
  if (ctaUrl && !/^https:\/\/\S+$/.test(ctaUrl)) return fail("The button link must start with https://");
  if (!process.env.RESEND_API_KEY) return fail("Email isn't set up yet (RESEND_API_KEY is missing on Vercel).");
  const b = { subject, body, ctaLabel, ctaUrl };

  if (to === "test") {
    if (!user.email) return fail("Your account has no email address to send a test to.");
    const r = await sendBroadcast({ ...b, subject: `[TEST] ${subject}` }, [{ email: user.email, full_name: user.name, unsub_token: "00000000-0000-0000-0000-000000000000" }], `test/${user.id}/${Date.now()}`);
    return r.sent ? ok(`Test sent to ${user.email}.`) : fail("The test didn't send. Check the Resend key and the sending domain.");
  }

  const db = serviceClient();
  if (!db) return fail("The server isn't connected to the database.");
  const recipients = await marketingRecipients();
  if (!recipients.length) return fail("No customer has opted in to offer emails yet.");
  const { data: row, error } = await db
    .from("email_broadcasts")
    .insert({ subject, body, cta_label: ctaLabel, cta_url: ctaUrl, recipients: recipients.length, created_by: user.id })
    .select("id")
    .single();
  if (error || !row) return fail("Couldn't start the send. Please try again.");
  const r = await sendBroadcast(b, recipients, `broadcast/${row.id}`);
  await db.from("email_broadcasts").update({ sent: r.sent, failed: r.failed, finished_at: new Date().toISOString() }).eq("id", row.id);
  revalidatePath("/admin/emails");
  return r.failed ? fail(`Sent to ${r.sent}; ${r.failed} failed. See Resend → Logs.`) : ok(`Sent to ${r.sent} customer${r.sent === 1 ? "" : "s"}.`);
}
