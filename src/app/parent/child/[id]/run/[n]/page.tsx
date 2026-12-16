import { notFound, redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getChildFor } from "@/lib/data";
import { ageGroupOf, ageLabel, ageOf } from "@/lib/age";
import { getSession, isMeasure } from "@/lib/program";
import SessionRunner from "@/components/SessionRunner";

export default async function ParentRunPage({ params }: { params: Promise<{ id: string; n: string }> }) {
  const user = await requireRole("parent");
  const { id, n } = await params;
  const child = await getChildFor(user, Number(id));
  const no = Number(n);
  if (!child || !(no >= 1 && no <= 25)) notFound();
  if (isMeasure(no)) redirect(`/parent/child/${child.id}`);
  const age = ageOf(child.birthDate), ag = ageGroupOf(age);
  return <SessionRunner child={{ id: child.id, name: child.fullName, ageText: ageLabel(age), ag }} plan={getSession(no, ag)} mode="home" exitHref={`/parent/child/${child.id}`} />;
}
