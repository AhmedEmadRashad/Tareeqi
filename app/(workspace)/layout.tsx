import { headers } from "next/headers"
import { redirect } from "next/navigation"
import { WorkspaceShell } from "@/components/workspace-shell"
import { auth } from "@/lib/auth"

export default async function WorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect("/sign-in")

  return (
    <WorkspaceShell user={{
      id: session.user.id,
      name: session.user.name,
      email: session.user.email,
      role: typeof session.user.role === "string" ? session.user.role : "student",
    }}>
      {children}
    </WorkspaceShell>
  )
}
