import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function ParentLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("parent");
  return <AppShell role="parent" name={user.name}>{children}</AppShell>;
}
