export async function apiRequest<T = unknown>(url: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url, {
    ...init,
    credentials: "same-origin",
    headers: {
      ...(init.body instanceof FormData ? {} : { "content-type": "application/json" }),
      ...init.headers,
    },
  })
  const payload = response.status === 204 ? null : await response.json().catch(() => null)
  if (!response.ok) {
    const message = payload && typeof payload === "object" && "error" in payload && typeof payload.error === "string"
      ? payload.error
      : "Something went wrong. Please try again."
    throw new Error(message)
  }
  return payload as T
}

export async function jsonBody<T>(url: string, method: "POST" | "PATCH" | "DELETE", body: unknown) {
  return apiRequest<T>(url, { method, body: JSON.stringify(body) })
}
