"use client";

import { startTransition, useActionState } from "react";
import { useLang } from "@/components/LangProvider";
import { product as dict } from "@/i18n/product";
import { submitReview, type ReviewState } from "./actions";

export function ReviewForm({ slug }: { slug: string }) {
  const lang = useLang();
  const t = dict[lang].reviews.form;
  const [state, action, pending] = useActionState<ReviewState, FormData>(submitReview.bind(null, slug, lang), null);

  if (state?.ok) return <p className="notice ok">{state.message}</p>;

  return (
    <details className="review-form">
      <summary className="btn btn-ghost">{t.open}</summary>
      <form
        className="form-grid two"
        style={{ marginTop: 16 }}
        // keep the text if the review is refused (React clears forms submitted through the action prop)
        onSubmit={(e) => {
          e.preventDefault();
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
      >
        <div className="field">
          <label htmlFor="rf-name">{t.name}</label>
          <input id="rf-name" name="name" maxLength={40} autoComplete="given-name" required />
        </div>
        <div className="field">
          <label htmlFor="rf-area">{t.area}</label>
          <input id="rf-area" name="area" maxLength={40} placeholder={t.areaHint} />
        </div>
        <input type="text" name="website" tabIndex={-1} autoComplete="off" hidden aria-hidden="true" />
        <fieldset className="full rating-pick">
          <legend>{t.rating}</legend>
          {[5, 4, 3, 2, 1].map((n) => (
            <span key={n} style={{ display: "contents" }}>
              <input type="radio" name="rating" id={`rf-r${n}`} value={n} defaultChecked={n === 5} />
              <label htmlFor={`rf-r${n}`} aria-label={t.stars(n)}>
                ★
              </label>
            </span>
          ))}
        </fieldset>
        <div className="field full">
          <label htmlFor="rf-text">{t.text}</label>
          <textarea id="rf-text" name="text" maxLength={400} required placeholder={t.textHint} />
        </div>
        <p className="notice full" style={{ margin: 0 }}>
          {t.rules}
        </p>
        {state && !state.ok && (
          <p className="notice err full" role="alert" style={{ margin: 0 }}>
            {state.message}
          </p>
        )}
        <div className="full">
          <button className="btn btn-primary" type="submit" disabled={pending}>
            {pending ? t.sending : t.send}
          </button>
        </div>
      </form>
    </details>
  );
}
