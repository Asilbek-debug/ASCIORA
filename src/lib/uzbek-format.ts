import type { Config } from "./config";

const locale = "uz-Latn-UZ";
const timeZone = "Asia/Tashkent";
const date = new Intl.DateTimeFormat(locale, { day: "2-digit", month: "2-digit", year: "numeric", timeZone });
const time = new Intl.DateTimeFormat(locale, { timeStyle: "short", hourCycle: "h23", timeZone });
const number = new Intl.NumberFormat(locale, { maximumFractionDigits: 3 });
const decimal = new Intl.NumberFormat(locale, { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function calendarDate(timestamp: number) {
  const { day, month, year } = Object.fromEntries(date.formatToParts(timestamp).map(({ type, value }) => [type, value]));
  return `${day}.${month}.${year.padStart(4, "0")}`;
}

export function formatDate(value: string | null) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isNaN(timestamp) ? "—" : calendarDate(timestamp);
}

export function formatDateTime(value: string | null) {
  const timestamp = value ? Date.parse(value) : NaN;
  return Number.isNaN(timestamp) ? "—" : `${calendarDate(timestamp)}, ${time.format(timestamp)}`;
}

export const formatNumber = number.format;
export const formatDecimal = decimal.format;

export function aspectLabel(aspect: Config["aspect"]) {
  if (aspect === "original") return "Rasmning asl nisbati";
  if (aspect === "custom") return "Maxsus nisbat";
  return aspect;
}
