import type { Metadata } from "next";
import Link from "next/link";
import { listPerformers } from "@/lib/queries/performers";
import { PerformerForm } from "@/components/admin/performer-form";

export const metadata: Metadata = { title: "Admin · Performers" };

export default async function AdminPerformersPage() {
  const performers = await listPerformers();

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <h1 className="font-heading text-2xl tracking-wide">Performers</h1>
        <ul className="mt-4 divide-y divide-border">
          {performers.map((p) => (
            <li key={p.id}>
              <Link
                href={`/admin/performers/${p.id}/edit`}
                className="flex items-center justify-between py-2.5 text-sm hover:text-brand"
              >
                <span>{p.name}</span>
                <span className="text-xs text-muted-foreground">{p.primary_category}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="font-heading mb-4 text-lg tracking-wide">Create performer</h2>
        <PerformerForm />
      </div>
    </div>
  );
}
