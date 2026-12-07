import { apiRequest } from "@/lib/client-api"

export const fetcher = <T,>(url: string) => apiRequest<T>(url)

export function formatDate(value: string | Date, locale = "en") {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { day: "numeric", month: "short" }).format(new Date(value))
}

export function formatDateTime(value: string | Date, locale = "en") {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value))
}

export function todayLabel(locale = "en") {
  return new Intl.DateTimeFormat(locale === "ar" ? "ar-EG" : "en-GB", { weekday: "long", day: "numeric", month: "long" }).format(new Date())
}
