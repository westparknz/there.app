import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { Wordmark } from "@/components/shared/wordmark";

const LINKS = [
  { href: "/admin", label: "Dashboard" },
  { href: "/admin/requests", label: "Requests" },
  { href: "/admin/events", label: "Events" },
  { href: "/admin/performers", label: "Performers" },
  { href: "/admin/venues", label: "Venues" },
];

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();
  if (!profile) redirect("/login");
  if (!profile.is_admin) redirect("/home");

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border px-4 py-3">
        <div className="mx-auto flex max-w-4xl items-center justify-between">
          <div className="flex items-center gap-6">
            <Link href="/admin">
              <Wordmark className="text-lg" />
            </Link>
            <span className="text-xs text-muted-foreground uppercase">Admin</span>
          </div>
          <Link href="/home" className="text-sm text-muted-foreground hover:text-foreground">
            Back to app
          </Link>
        </div>
        <nav className="mx-auto mt-3 flex max-w-4xl gap-4 overflow-x-auto text-sm">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="shrink-0 text-muted-foreground hover:text-foreground"
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </header>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
