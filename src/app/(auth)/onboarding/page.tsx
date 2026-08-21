import type { Metadata } from "next";
import { OnboardingForm } from "@/components/auth/onboarding-form";

export const metadata: Metadata = { title: "Set up your profile" };

export default function OnboardingPage() {
  return (
    <div>
      <h1 className="mb-1 text-center text-xl font-medium">Set up your profile</h1>
      <p className="mb-6 text-center text-sm text-muted-foreground">
        One last step before you start logging shows.
      </p>
      <OnboardingForm />
    </div>
  );
}
