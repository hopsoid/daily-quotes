"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Lock, LogIn } from "lucide-react";

const FIELD =
  "w-full rounded-lg border border-white/15 bg-white/5 px-4 py-3 font-sans text-white placeholder:text-white/40 focus:border-white/40 focus:outline-none";

export function LoginForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setPending(true);
    setError(null);

    const data = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: data.get("username"),
          password: data.get("password"),
        }),
      });
      if (res.ok) {
        router.push("/admin");
        router.refresh();
        return;
      }
      setError(res.status === 401 ? "Invalid credentials" : "Sign-in failed");
    } catch {
      setError("Sign-in failed");
    } finally {
      setPending(false);
    }
  };

  return (
    <form
      onSubmit={submit}
      className="w-full max-w-sm rounded-2xl border border-white/10 bg-white/5 p-8 backdrop-blur-md"
    >
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/10">
          <Lock className="h-5 w-5 text-white" />
        </span>
        <h1 className="font-serif text-2xl text-white">Daily Quotes Admin</h1>
      </div>

      <label className="mb-4 block">
        <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60">
          Username
        </span>
        <input name="username" required autoComplete="username" className={FIELD} />
      </label>

      <label className="mb-6 block">
        <span className="mb-1.5 block font-sans text-xs uppercase tracking-widest text-white/60">
          Password
        </span>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={FIELD}
        />
      </label>

      {error && (
        <p className="mb-4 rounded-lg border border-rose-400/30 bg-rose-400/10 px-3 py-2 font-sans text-sm text-rose-300">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center gap-2 rounded-lg bg-white px-4 py-3 font-sans text-sm font-medium text-neutral-900 transition-opacity hover:opacity-90 disabled:opacity-50"
      >
        <LogIn className="h-4 w-4" />
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
