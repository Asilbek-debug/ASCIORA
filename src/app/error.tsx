"use client";
import { RouteMessage } from "@/components/route-message";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return <RouteMessage retry={reset} />;
}
