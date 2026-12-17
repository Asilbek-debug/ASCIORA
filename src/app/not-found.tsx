import Link from "next/link";
export default function MissingPage() {
  return <main className="inner-page"><div className="panel empty"><h1>Page unavailable</h1><p className="muted">This page is missing or your account cannot access it.</p><Link className="button primary" href="/">Back to Studio</Link></div></main>;
}
