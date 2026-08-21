import type { Metadata } from "next";
import { SignUpForm } from "@/components/auth/sign-up-form";

export const metadata: Metadata = { title: "Join" };

export default function SignUpPage() {
  return (
    <div>
      <h1 className="mb-6 text-center text-xl font-medium">Join THERE</h1>
      <SignUpForm />
    </div>
  );
}
