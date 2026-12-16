import type { ReactNode } from "react";
import { AppShell } from "@/components/AppShell";
import { requireRole } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function SpecialistLayout({ children }: { children: ReactNode }) {
  const user = await requireRole("specialist");
  return <AppShell role="specialist" name={user.name} center={user.centerName}>{children}</AppShell>;
}
