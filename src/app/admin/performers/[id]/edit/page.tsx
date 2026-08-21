import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { PerformerForm } from "@/components/admin/performer-form";
import type { Performer } from "@/lib/queries/performers";

export const metadata: Metadata = { title: "Admin · Edit performer" };

export default async function EditPerformerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: performer } = await supabase
    .from("performers")
    .select("*")
    .eq("id", id)
    .maybeSingle<Performer>();
  if (!performer) notFound();

  return (
    <div className="max-w-lg">
      <h1 className="font-heading text-2xl tracking-wide">Edit {performer.name}</h1>
      <div className="mt-4">
        <PerformerForm performer={performer} />
      </div>
    </div>
  );
}
