import Link from "next/link";
import { Wordmark } from "@/components/shared/wordmark";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <Link href="/" className="mb-8">
        <Wordmark className="text-3xl" />
      </Link>
      <div className="w-full max-w-sm">{children}</div>
    </div>
  );
}
