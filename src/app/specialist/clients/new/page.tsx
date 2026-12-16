import Link from "next/link";
import { NewChildForm } from "@/components/ui-client";
import { AGE_GROUPS, AGE_GROUP_LABEL } from "@/lib/types";

export default function NewClient() {
  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link href="/specialist" className="text-sm font-bold text-ink-soft hover:text-primary-dark">← Panelə qayıt</Link>
      <div>
        <h1 className="text-3xl font-black">Yeni klient</h1>
        <p className="mt-1 text-ink-soft">Doğum tarixinə görə proqram avtomatik seçilir: {AGE_GROUPS.map((g) => AGE_GROUP_LABEL[g]).join(" · ")}. Cins və yaş hesabatdakı norma müqayisəsində istifadə olunur.</p>
      </div>
      <NewChildForm />
    </div>
  );
}
