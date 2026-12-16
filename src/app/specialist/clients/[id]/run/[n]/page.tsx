import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import { getChildFor } from "@/lib/data";
import { ageGroupOf, ageLabel, ageOf } from "@/lib/age";
import { getSession } from "@/lib/program";
import SessionRunner from "@/components/SessionRunner";

export default async function RunPage({ params, searchParams }: { params: Promise<{ id: string; n: string }>; searchParams: Promise<{ fast?: string }> }) {
  const user = await requireRole("specialist");
  const { id, n } = await params;
  const { fast } = await searchParams;
  const child = await getChildFor(user, Number(id));
  const no = Number(n);
  if (!child || !(no >= 1 && no <= 25)) notFound();
  const age = ageOf(child.birthDate), ag = ageGroupOf(age);
  return (
    <div>
      <SessionRunner child={{ id: child.id, name: child.fullName, ageText: ageLabel(age), ag }} plan={getSession(no, ag)} mode="center" exitHref={`/specialist/clients/${child.id}`} fast={fast === "1"} parentName={child.parentName ?? ""} />
      <div className="pb-8 text-center text-xs text-ink-soft">
        {fast === "1" ? <a className="underline" href={`/specialist/clients/${child.id}/run/${no}`}>Tam müddətli rejimə keç</a> : <a className="underline" href={`/specialist/clients/${child.id}/run/${no}?fast=1`}>Sürətli sınaq rejimi (müddətlər qısaldılır — yalnız yoxlama üçün)</a>}
      </div>
    </div>
  );
}
