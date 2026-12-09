import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { BrandLogo } from "@/components/brand/brand-logo";
import { MobileNav, SidebarNav } from "@/components/layout/sidebar-nav";
import { BRAND } from "@/lib/branding";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, clinic_name")
    .eq("id", user.id)
    .single();

  const name = profile?.full_name || user.email || "Funcionário";
  const initial = name.trim().charAt(0).toUpperCase();

  return (
    <div className="app-shell min-h-screen">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-60 flex-col border-r border-slate-200 bg-white lg:flex">
        <div className="px-4 py-5">
          <BrandLogo variant="sidebar" />
        </div>
        <SidebarNav />
      </aside>

      <div className="lg:pl-60">
        <header className="sticky top-0 z-20 border-b border-slate-200 bg-white">
          <div className="flex items-center justify-between gap-3 px-4 py-3 lg:px-6">
            <div className="lg:hidden">
              <BrandLogo variant="header" showTagline={false} />
            </div>
            <p className="hidden text-sm text-slate-500 lg:block">{BRAND.name}</p>
            <div className="ml-auto flex items-center gap-3">
              <div className="hidden text-right sm:block">
                <p className="text-sm font-medium leading-tight text-slate-800">{name}</p>
                <p className="text-xs text-slate-400">Funcionário</p>
              </div>
              <div
                className="flex h-9 w-9 items-center justify-center rounded-full bg-teal-500 text-sm font-semibold text-white"
                aria-hidden
              >
                {initial}
              </div>
              <SignOutButton header />
            </div>
          </div>
          <div className="lg:hidden">
            <MobileNav />
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] p-4 sm:p-5 lg:px-6 lg:py-6">{children}</main>
      </div>
    </div>
  );
}
