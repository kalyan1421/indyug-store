// Loading state for every admin page; each page reads live data per request.
export default function Loading() {
  return <p className="adm-muted" aria-busy="true">Loading…</p>;
}
