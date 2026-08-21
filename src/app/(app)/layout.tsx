import Link from "next/link";
import { getCurrentProfile } from "@/lib/queries/profiles";
import { SidebarNav } from "@/components/nav/sidebar-nav";
import { BottomNav } from "@/components/nav/bottom-nav";
import { Wordmark } from "@/components/shared/wordmark";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const profile = await getCurrentProfile();

  return (
    <div className="flex min-h-screen">
      <SidebarNav profile={profile} />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-border bg-background/95 px-4 py-3 backdrop-blur md:hidden">
          <Link href="/home">
            <Wordmark className="text-xl" />
          </Link>
        </header>

        <main className="flex-1 pb-20 md:pb-0">{children}</main>
      </div>

      <BottomNav username={profile?.username ?? null} />
    </div>
  );
}
