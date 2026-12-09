"use client";

import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";

export function SignOutButton({
  compact,
  light,
  header,
}: {
  compact?: boolean;
  light?: boolean;
  header?: boolean;
}) {
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <button
      onClick={handleSignOut}
      className={cn(
        "flex items-center gap-2 text-sm transition",
        header
          ? "rounded-xl border border-slate-200 bg-white px-3 py-2 font-medium text-slate-600 hover:bg-slate-50"
          : light
            ? "mt-2 text-teal-200/80 hover:text-white"
            : "mt-2 text-slate-500 hover:text-red-600"
      )}
    >
      <LogOut className="h-4 w-4" />
      {!compact && "Sair"}
    </button>
  );
}
