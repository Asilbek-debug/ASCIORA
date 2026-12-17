import type { Config } from "./config";

const locale = "uz-Latn-UZ";
const timeZone = "Asia/Tashkent";
const date = new Intl.DateTimeFormat(locale, { dateStyle: "long", timeZone });
const time = new Intl.DateTimeFormat(locale, { timeStyle: "short", hourCycle: "h23", timeZone });
const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export function formatDate(value: string | null) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isNaN(timestamp) ? "—" : date.format(timestamp);
}

export function formatDateTime(value: string | null) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isNaN(timestamp) ? "—" : `${date.format(timestamp)}, ${time.format(timestamp)}`;
}

export const formatNumber = number.format;
export const formatDecimal = decimal.format;

export function aspectLabel(aspect: Config["aspect"]) {
  if (aspect === "original") return "Rasmning asl nisbati";
  if (aspect === "custom") return "Maxsus nisbat";
  return aspect;
}
