"use client";

import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";

export function LogoutButton() {
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" }).catch(() => undefined);
    router.push("/");
    router.refresh();
  };

  return (
    <button
      type="button"
      onClick={() => void logout()}
      className="flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-2 font-sans text-sm text-white transition-colors hover:bg-white/20"
    >
      <LogOut className="h-4 w-4" />
      Sign out
    </button>
  );
}
