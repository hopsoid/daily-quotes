import type { Metadata } from "next";
import { LoginForm } from "@/components/admin/LoginForm";

export const metadata: Metadata = { title: "Sign in — Daily Quotes" };

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-neutral-950 px-6">
      <LoginForm />
    </main>
  );
}
