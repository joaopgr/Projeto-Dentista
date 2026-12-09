import Link from "next/link";
import {
  format,
  startOfWeek,
  endOfWeek,
  addWeeks,
  subWeeks,
  startOfDay,
  endOfDay,
  addDays,
  subDays,
  isToday,
} from "date-fns";
import { ptBR } from "date-fns/locale";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { Card } from "@/components/ui/card";
import { AppointmentCalendar } from "@/components/appointments/appointment-calendar";
import { TomorrowRemindersPanel } from "@/components/appointments/tomorrow-reminders-panel";
import { formatAppointmentRange } from "@/lib/appointments/calendar";
import { QuickConfirmButton } from "@/components/appointments/quick-confirm-button";
import { fetchReminderAppointments } from "@/lib/appointments/tomorrow-reminders";
import { getAppBaseUrl } from "@/lib/app-url";
import { normalizeRelation } from "@/lib/utils";
import {
  APPOINTMENT_STATUS_LABELS,
  formatDurationMinutes,
  type AppointmentWithPatient,
} from "@/types/database";

export default async function AgendaPage({
  searchParams,
}: {
  searchParams: Promise<{ semana?: string; dia?: string; view?: string }>;
}) {
  const params = await searchParams;
  const view =
    params.view === "semana"
      ? "semana"
      : params.view === "calendario"
        ? "calendario"
        : "hoje";

  if (view === "hoje") {
    return <TodayView dia={params.dia} />;
  }

  if (view === "calendario") {
    return <CalendarView semana={params.semana} />;
  }

  return <WeekView semana={params.semana} />;
}

async function TodayView({ dia }: { dia?: string }) {
  const baseDate = dia ? new Date(dia + "T12:00:00") : new Date();
  const dayStart = startOfDay(baseDate);
  const dayEnd = endOfDay(baseDate);

  const prevDay = format(subDays(dayStart, 1), "yyyy-MM-dd");
  const nextDay = format(addDays(dayStart, 1), "yyyy-MM-dd");
  const dayParam = format(dayStart, "yyyy-MM-dd");

  const supabase = await createClient();
  const [{ data: appointments }, reminderAppointments] = await Promise.all([
    supabase
      .from("appointments")
      .select("*, patients(id, full_name, phone)")
      .gte("scheduled_at", dayStart.toISOString())
      .lte("scheduled_at", dayEnd.toISOString())
      .neq("status", "cancelled")
      .order("scheduled_at", { ascending: true }),
    fetchReminderAppointments(),
  ]);

  const list = normalizeAppointments(appointments);
  const appUrl = getAppBaseUrl();

  return (
    <div className="space-y-6">
      <AgendaHeader
        title="Agenda"
        subtitle={format(dayStart, "EEEE, d 'de' MMMM", { locale: ptBR })}
        isToday={isToday(dayStart)}
      />

      <TomorrowRemindersPanel appointments={reminderAppointments} appUrl={appUrl} />

      <ViewTabs active="hoje" />

      <DayNavigation
        prevHref={`/agenda?view=hoje&dia=${prevDay}`}
        nextHref={`/agenda?view=hoje&dia=${nextDay}`}
        currentHref="/agenda?view=hoje"
        currentLabel={isToday(dayStart) ? "Hoje" : format(dayStart, "d/MM", { locale: ptBR })}
      />

      <Card>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="font-semibold text-slate-900">
            {list.length} consulta(s) neste dia
          </h2>
        </div>

        {list.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">
            Nenhuma consulta agendada para este dia.
          </p>
        ) : (
          <ul className="space-y-3">
            {list.map((apt) => (
              <li key={apt.id} className="list-row">
                <Link href={`/agenda/${apt.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                  <div className="flex shrink-0 flex-col items-center justify-center rounded-md bg-teal-900 px-3 py-2 text-white">
                    <span className="text-sm font-bold leading-tight">
                      {formatAppointmentRange(apt.scheduled_at, apt.duration_minutes)}
                    </span>
                    <span className="mt-0.5 text-[10px] font-medium text-white/80">
                      {formatDurationMinutes(apt.duration_minutes)}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {apt.patients.full_name}
                    </p>
                    <p className="text-sm text-slate-500">
                      {apt.procedure_type || "Consulta"} · {apt.patients.phone}
                    </p>
                  </div>
                </Link>
                <div className="flex shrink-0 items-center gap-2">
                  {apt.status === "scheduled" && (
                    <QuickConfirmButton appointmentId={apt.id} />
                  )}
                  <StatusBadge status={apt.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
}

async function CalendarView({ semana }: { semana?: string }) {
  const baseDate = semana ? new Date(semana + "T12:00:00") : new Date();
  const weekStart = startOfWeek(baseDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(baseDate, { weekStartsOn: 1 });

  const prevWeek = format(subWeeks(weekStart, 1), "yyyy-MM-dd");
  const nextWeek = format(addWeeks(weekStart, 1), "yyyy-MM-dd");
  const weekParam = format(weekStart, "yyyy-MM-dd");

  const supabase = await createClient();
  const [{ data: appointments }, reminderAppointments] = await Promise.all([
    supabase
      .from("appointments")
      .select("*, patients(id, full_name, phone)")
      .gte("scheduled_at", weekStart.toISOString())
      .lte("scheduled_at", weekEnd.toISOString())
      .order("scheduled_at", { ascending: true }),
    fetchReminderAppointments(),
  ]);

  const list = normalizeAppointments(appointments);
  const appUrl = getAppBaseUrl();

  return (
    <div className="space-y-6">
      <AgendaHeader
        title="Agenda"
        subtitle={`${format(weekStart, "d MMM", { locale: ptBR })} — ${format(weekEnd, "d MMM yyyy", { locale: ptBR })}`}
      />

      <TomorrowRemindersPanel appointments={reminderAppointments} appUrl={appUrl} />

      <ViewTabs active="calendario" />

      <DayNavigation
        prevHref={`/agenda?view=calendario&semana=${prevWeek}`}
        nextHref={`/agenda?view=calendario&semana=${nextWeek}`}
        currentHref={`/agenda?view=calendario&semana=${weekParam}`}
        currentLabel="Semana atual"
      />

      <AppointmentCalendar weekStart={weekParam} appointments={list} />
    </div>
  );
}

async function WeekView({ semana }: { semana?: string }) {
  const baseDate = semana ? new Date(semana + "T12:00:00") : new Date();
  const weekStart = startOfWeek(baseDate, { weekStartsOn: 1 });
  const weekEnd = endOfWeek(baseDate, { weekStartsOn: 1 });

  const prevWeek = format(subWeeks(weekStart, 1), "yyyy-MM-dd");
  const nextWeek = format(addWeeks(weekStart, 1), "yyyy-MM-dd");

  const supabase = await createClient();
  const [{ data: appointments }, reminderAppointments] = await Promise.all([
    supabase
      .from("appointments")
      .select("*, patients(id, full_name, phone)")
      .gte("scheduled_at", weekStart.toISOString())
      .lte("scheduled_at", weekEnd.toISOString())
      .order("scheduled_at", { ascending: true }),
    fetchReminderAppointments(),
  ]);

  const grouped = groupByDay(normalizeAppointments(appointments));
  const appUrl = getAppBaseUrl();

  return (
    <div className="space-y-6">
      <AgendaHeader
        title="Agenda"
        subtitle={`${format(weekStart, "d MMM", { locale: ptBR })} — ${format(weekEnd, "d MMM yyyy", { locale: ptBR })}`}
      />

      <TomorrowRemindersPanel appointments={reminderAppointments} appUrl={appUrl} />

      <ViewTabs active="semana" />

      <DayNavigation
        prevHref={`/agenda?view=semana&semana=${prevWeek}`}
        nextHref={`/agenda?view=semana&semana=${nextWeek}`}
        currentHref="/agenda?view=semana"
        currentLabel="Semana atual"
      />

      <div className="grid gap-4 lg:grid-cols-2">
        {Array.from({ length: 7 }, (_, i) => {
          const day = addDays(weekStart, i);
          const dayKey = format(day, "yyyy-MM-dd");
          const dayAppointments = grouped.get(dayKey) || [];
          const today = isToday(day);

          return (
            <Card
              key={dayKey}
              className={today ? "ring-2 ring-teal-200/60 ring-offset-2" : dayAppointments.length === 0 ? "opacity-85" : ""}
            >
              <div className="mb-3 flex items-center justify-between">
                <h2 className="font-semibold capitalize text-slate-900">
                  {format(day, "EEEE, d/MM", { locale: ptBR })}
                  {today && (
                    <span className="ml-2 rounded-md bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-700">
                      Hoje
                    </span>
                  )}
                </h2>
                <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-600">
                  {dayAppointments.length} consulta(s)
                </span>
              </div>

              {dayAppointments.length === 0 ? (
                <p className="py-4 text-center text-sm text-slate-400">Sem consultas</p>
              ) : (
                <ul className="space-y-2">
                  {dayAppointments.map((apt) => (
                    <li key={apt.id}>
                      <Link
                        href={`/agenda/${apt.id}`}
                        className="block rounded-md border border-transparent bg-slate-50/50 p-3.5 transition-all duration-200 hover:border-teal-100 hover:bg-teal-50/50 hover:shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-slate-900">
                              {formatAppointmentRange(apt.scheduled_at, apt.duration_minutes)} —{" "}
                              {apt.patients.full_name}
                            </p>
                            <p className="text-sm text-slate-500">
                              {apt.procedure_type || "Consulta"} ·{" "}
                              {formatDurationMinutes(apt.duration_minutes)}
                            </p>
                          </div>
                          <StatusBadge status={apt.status} />
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </Card>
          );
        })}
      </div>
    </div>
  );
}

function AgendaHeader({
  title,
  subtitle,
  isToday,
}: {
  title: string;
  subtitle: string;
  isToday?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="page-title">{title}</h1>
        <p className="page-subtitle capitalize">
          {subtitle}
          {isToday && (
            <span className="ml-2 rounded-md bg-teal-100 px-2 py-0.5 text-xs font-medium text-teal-700">
              Hoje
            </span>
          )}
        </p>
      </div>
      <Link
        href="/agenda/novo"
        className="btn-primary"
      >
        <Plus className="h-4 w-4" />
        Novo agendamento
      </Link>
    </div>
  );
}

function ViewTabs({ active }: { active: "hoje" | "semana" | "calendario" }) {
  return (
    <div className="pill-tabs flex-wrap">
      <Link
        href="/agenda?view=hoje"
        className={`pill-tab ${active === "hoje" ? "pill-tab-active" : ""}`}
      >
        Hoje
      </Link>
      <Link
        href="/agenda?view=semana"
        className={`pill-tab ${active === "semana" ? "pill-tab-active" : ""}`}
      >
        Lista semanal
      </Link>
      <Link
        href="/agenda?view=calendario"
        className={`pill-tab ${active === "calendario" ? "pill-tab-active" : ""}`}
      >
        Calendário
      </Link>
    </div>
  );
}

function DayNavigation({
  prevHref,
  nextHref,
  currentHref,
  currentLabel,
}: {
  prevHref: string;
  nextHref: string;
  currentHref: string;
  currentLabel: string;
}) {
  return (
    <div className="flex items-center justify-between">
      <Link
        href={prevHref}
        className="btn-ghost gap-1 px-3 py-2"
      >
        <ChevronLeft className="h-4 w-4" />
        Anterior
      </Link>
      <Link
        href={currentHref}
        className="rounded-md bg-teal-50 px-4 py-1.5 text-sm font-medium text-teal-700 transition hover:bg-teal-100"
      >
        {currentLabel}
      </Link>
      <Link
        href={nextHref}
        className="btn-ghost gap-1 px-3 py-2"
      >
        Próximo
        <ChevronRight className="h-4 w-4" />
      </Link>
    </div>
  );
}

function normalizeAppointments(raw: unknown): AppointmentWithPatient[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((row) => {
    const apt = row as AppointmentWithPatient & { patients: unknown };
    return {
      ...apt,
      patients: normalizeRelation(apt.patients) ?? {
        id: "",
        full_name: "Paciente",
        phone: "",
      },
    };
  });
}

function groupByDay(appointments: AppointmentWithPatient[] | null) {
  const map = new Map<string, AppointmentWithPatient[]>();
  appointments?.forEach((apt) => {
    const key = format(new Date(apt.scheduled_at), "yyyy-MM-dd");
    const list = map.get(key) || [];
    list.push(apt);
    map.set(key, list);
  });
  return map;
}

function StatusBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    scheduled: "bg-blue-100 text-blue-800",
    confirmed: "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200",
    completed: "bg-green-100 text-green-800",
    cancelled: "bg-red-100 text-red-800 ring-1 ring-red-200",
    no_show: "bg-orange-100 text-orange-800",
  };

  return (
    <span
      className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-medium ${colors[status] || "bg-slate-100 text-slate-700"}`}
    >
      {APPOINTMENT_STATUS_LABELS[status as keyof typeof APPOINTMENT_STATUS_LABELS] || status}
    </span>
  );
}
