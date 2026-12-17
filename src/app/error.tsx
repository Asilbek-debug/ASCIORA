"use client";
import Link from "next/link";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <main className="inner-page"><div className="panel empty"><h1>Something went wrong</h1><div className="dialog-actions"><button type="button" className="button primary" onClick={reset}>Try again</button><Link className="button" href="/">Studio</Link></div></div></main>;
}
