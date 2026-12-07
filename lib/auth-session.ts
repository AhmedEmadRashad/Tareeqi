import { auth } from "@/lib/auth"

export async function getUserFromHeaders(headers: Headers) {
  const session = await auth.api.getSession({ headers })
  return session?.user ?? null
}

export async function getRequestUser(request: Request) {
  return getUserFromHeaders(request.headers)
}
