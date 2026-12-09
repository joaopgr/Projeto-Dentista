import Link from "next/link";
import { format, startOfDay, endOfDay } from "date-fns";
import { formatAppointmentRange } from "@/lib/appointments/calendar";
import { ptBR } from "date-fns/locale";
import { AlertTriangle, Calendar, ChevronRight, Clock, Package, Users } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { BRAND } from "@/lib/branding";
import { Card } from "@/components/ui/card";
import { normalizeRelation } from "@/lib/utils";
import {
  APPOINTMENT_STATUS_LABELS,
  formatDurationMinutes,
  isLowStock,
} from "@/types/database";

export default async function DashboardPage() {
  const supabase = await createClient();
  const today = new Date();
  const dayStart = startOfDay(today).toISOString();
  const dayEnd = endOfDay(today).toISOString();

  const [
    { count: patientsCount },
    { count: todayAppointmentsCount },
    { data: todayAppointments },
    { data: materials, error: materialsError },
  ] = await Promise.all([
    supabase.from("patients").select("*", { count: "exact", head: true }),
    supabase
      .from("appointments")
      .select("*", { count: "exact", head: true })
      .gte("scheduled_at", dayStart)
      .lte("scheduled_at", dayEnd)
      .neq("status", "cancelled"),
    supabase
      .from("appointments")
      .select("*, patients(full_name, phone)")
      .gte("scheduled_at", dayStart)
      .lte("scheduled_at", dayEnd)
      .neq("status", "cancelled")
      .order("scheduled_at", { ascending: true }),
    supabase.from("materials").select("*"),
  ]);

  const materialsList = materialsError ? [] : (materials ?? []);
  const lowStockCount = materialsList.filter(isLowStock).length;

  return (
    <div className="space-y-8">
      <div className="text-center">
        <h1 className="text-3xl font-semibold tracking-tight text-slate-800">Painel</h1>
        <p className="mt-1 text-sm capitalize text-slate-500">
          {BRAND.name} · {format(today, "EEEE, d 'de' MMMM", { locale: ptBR })}
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          icon={<Users className="h-6 w-6" />}
          label="Pacientes"
          value={patientsCount ?? 0}
          href="/pacientes"
          color="teal"
        />
        <StatCard
          icon={<Calendar className="h-6 w-6" />}
          label="Consultas hoje"
          value={todayAppointmentsCount ?? 0}
          href="/agenda?view=hoje"
          color="blue"
        />
        <StatCard
          icon={<Package className="h-6 w-6" />}
          label="Estoque baixo"
          value={lowStockCount}
          href="/estoque"
          color="slate"
          alert={lowStockCount > 0}
        />
      </div>

      {lowStockCount > 0 && (
        <div className="flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-white">
            <AlertTriangle className="h-5 w-5 text-slate-600" />
          </div>
          <div className="flex-1">
            <p className="font-medium text-slate-800">
              {lowStockCount} material(is) com estoque baixo
            </p>
            <Link href="/estoque" className="text-sm text-teal-600 hover:underline">
              Verificar estoque →
            </Link>
          </div>
        </div>
      )}

      <Card className="overflow-hidden p-0">
        <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
          <div className="flex items-center gap-2">
            <Clock className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-semibold text-slate-900">Agenda de hoje</h2>
          </div>
          <Link
            href="/agenda?view=hoje"
            className="flex items-center gap-1 text-sm font-medium text-teal-600 hover:text-teal-700"
          >
            Ver completa
            <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="p-6">
          {!todayAppointments?.length ? (
            <div className="py-10 text-center">
              <Calendar className="mx-auto h-10 w-10 text-slate-300" />
              <p className="mt-3 text-sm text-slate-500">
                Nenhuma consulta agendada para hoje.
              </p>
            </div>
          ) : (
            <ul className="space-y-3">
              {todayAppointments.map((apt) => (
                <li key={apt.id}>
                  <Link
                    href={`/agenda/${apt.id}`}
                    className="list-row !flex-nowrap items-center"
                  >
                    <div className="flex shrink-0 flex-col items-center justify-center rounded-xl bg-teal-500 px-3 py-2 text-white">
                      <span className="text-sm font-bold leading-tight">
                        {formatAppointmentRange(apt.scheduled_at, apt.duration_minutes)}
                      </span>
                      <span className="mt-0.5 text-[10px] font-medium text-white/80">
                        {formatDurationMinutes(apt.duration_minutes)}
                      </span>
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-900">
                        {normalizeRelation(apt.patients)?.full_name ?? "Paciente"}
                      </p>
                      <p className="text-sm text-slate-500">
                        {apt.procedure_type || "Consulta"}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-md bg-slate-100 px-2 py-1 text-xs font-medium text-slate-700">
                      {APPOINTMENT_STATUS_LABELS[apt.status as keyof typeof APPOINTMENT_STATUS_LABELS]}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
  href,
  color,
  alert,
}: {
  icon: React.ReactNode;
  label: string;
  value: number;
  href: string;
  color: "teal" | "blue" | "slate";
  alert?: boolean;
}) {
  const iconBg = {
    teal: "bg-teal-500",
    blue: "bg-sky-500",
    slate: alert ? "bg-amber-500" : "bg-teal-500",
  };

  return (
    <Link href={href} className="group">
      <div
        className={`flex items-center justify-between rounded-2xl border bg-white p-5 shadow-sm transition group-hover:-translate-y-0.5 group-hover:shadow-md ${alert ? "border-amber-200" : "border-slate-100"}`}
      >
        <div>
          <p className="text-sm text-slate-500">{label}</p>
          <p className="mt-1 text-3xl font-semibold text-slate-800">{value}</p>
        </div>
        <div className={`flex h-12 w-12 items-center justify-center rounded-xl text-white ${iconBg[color]}`}>
          {icon}
        </div>
      </div>
    </Link>
  );
}
