-- Order confirmation emails (Resend). lang: the language the customer checked out in, for the email.
-- confirmation_sent_at: claimed by one atomic update before sending, so the Razorpay webhook and the checkout
-- callback (which may both report the same payment) never send twice. Only the service role writes these.
alter table public.orders
  add column lang text not null default 'en' check (lang in ('en', 'te')),
  add column confirmation_sent_at timestamptz;
