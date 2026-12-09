"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { formatIsoDate } from "@/lib/documents";
import { formatAppointmentRange } from "@/lib/appointments/calendar";
import { locationTypeLabel, parseSurfaces } from "@/lib/teeth";
import { cn, formatCurrency, splitScheduledAt } from "@/lib/utils";
import {
  type Appointment,
  type PatientDocument,
  type TreatmentLocationType,
  type TreatmentPlan,
} from "@/types/database";

type Filter = "tudo" | "procedimento" | "consulta" | "documento";

type HistoryRow = {
  id: string;
  at: number;
  dateLabel: string;
  kind: Exclude<Filter, "tudo">;
  title: string;
  detail: string;
  href?: string;
  document?: PatientDocument;
};

function localLabel(item: {
  location_type: string | null;
  tooth: string | null;
  region: string | null;
  surfaces: string | null;
}): string {
  const location = (item.location_type || "tooth") as TreatmentLocationType;
  if (location === "tooth") {
    if (!item.tooth) return "Dente";
    const faces = parseSurfaces(item.surfaces);
    if (!faces.length) return `Dente ${item.tooth}`;
    return `Dente ${item.tooth} (${faces.join("-")})`;
  }
  if (item.region) return `${locationTypeLabel(location)} · ${item.region}`;
  return locationTypeLabel(location);
}

function dateLabelFromIso(iso: string): string {
  const { date } = splitScheduledAt(iso);
  return formatIsoDate(date);
}

export function PatientHistory({
  appointments,
  treatmentPlans,
  documents,
  onShowPlan,
}: {
  appointments: Appointment[];
  treatmentPlans: TreatmentPlan[];
  documents: PatientDocument[];
  onShowPlan: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("tudo");
  const [printText, setPrintText] = useState("");

  const rows = useMemo(() => {
    const list: HistoryRow[] = [];

    for (const plan of treatmentPlans) {
      for (const item of plan.treatment_plan_items || []) {
        if (item.status !== "done") continue;
        const when = item.updated_at || item.created_at;
        list.push({
          id: `item-${item.id}`,
          at: new Date(when).getTime(),
          dateLabel: dateLabelFromIso(when),
          kind: "procedimento",
          title: item.condition || item.procedure_type,
          detail: [localLabel(item), item.procedure_type, formatCurrency(Number(item.amount))]
            .filter(Boolean)
            .join(" · "),
        });
      }
    }

    for (const appointment of appointments) {
      if (appointment.status !== "completed") continue;
      list.push({
        id: `apt-${appointment.id}`,
        at: new Date(appointment.scheduled_at).getTime(),
        dateLabel: dateLabelFromIso(appointment.scheduled_at),
        kind: "consulta",
        title: appointment.procedure_type || "Consulta",
        detail: formatAppointmentRange(appointment.scheduled_at, appointment.duration_minutes),
        href: `/agenda/${appointment.id}`,
      });
    }

    for (const document of documents) {
      const issued = document.issued_on.slice(0, 10);
      list.push({
        id: `doc-${document.id}`,
        at: new Date(`${issued}T12:00:00`).getTime(),
        dateLabel: formatIsoDate(issued),
        kind: "documento",
        title: document.title,
        detail: "Documento emitido",
        document,
      });
    }

    return list.sort((a, b) => b.at - a.at);
  }, [appointments, documents, treatmentPlans]);

  const visible = filter === "tudo" ? rows : rows.filter((row) => row.kind === filter);
  const counts = {
    procedimento: rows.filter((row) => row.kind === "procedimento").length,
    consulta: rows.filter((row) => row.kind === "consulta").length,
    documento: rows.filter((row) => row.kind === "documento").length,
  };

  function reprint(documentRow: PatientDocument) {
    setPrintText(documentRow.body);
    document.body.classList.add("printing-document");
    window.setTimeout(() => {
      window.print();
      document.body.classList.remove("printing-document");
    }, 200);
  }

  const filters: { id: Filter; label: string }[] = [
    { id: "tudo", label: "Tudo" },
    { id: "procedimento", label: "Procedimentos" },
    { id: "consulta", label: "Consultas" },
    { id: "documento", label: "Documentos" },
  ];

  return (
    <div className="space-y-4">
      <div className="history-screen space-y-4">
        <p className="text-sm text-slate-500">
          {counts.procedimento} procedimento(s) concluído(s) · {counts.consulta} consulta(s) ·{" "}
          {counts.documento} documento(s)
        </p>

        <div className="flex flex-wrap gap-2">
          {filters.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={cn(
                "rounded-md border px-3 py-1.5 text-xs font-medium",
                filter === item.id
                  ? "border-teal-900 bg-teal-900 text-white"
                  : "border-slate-200 bg-white text-slate-600"
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        {!visible.length ? (
          <div className="rounded-lg border border-slate-200 bg-white px-4 py-10 text-center text-sm text-slate-500">
            Nada nesta lista ainda. Procedimentos entram aqui quando são marcados como concluídos no{" "}
            <button type="button" className="font-medium text-teal-800 hover:underline" onClick={onShowPlan}>
              Plano
            </button>
            . Consultas entram quando o atendimento é concluído.
          </div>
        ) : (
          <div className="divide-y divide-slate-100 overflow-hidden rounded-lg border border-slate-200 bg-white">
            {visible.map((row) => {
              const content = (
                <>
                  <div>
                    <p className="text-xs font-medium uppercase tracking-wide text-slate-400">
                      {row.dateLabel} · {row.kind === "procedimento" ? "Procedimento" : row.kind === "consulta" ? "Consulta" : "Documento"}
                    </p>
                    <p className="font-medium text-slate-900">{row.title}</p>
                    <p className="text-sm text-slate-600">{row.detail}</p>
                  </div>
                  {row.document && (
                    <button
                      type="button"
                      className="btn-soft"
                      onClick={(event) => {
                        event.preventDefault();
                        event.stopPropagation();
                        reprint(row.document as PatientDocument);
                      }}
                    >
                      Imprimir
                    </button>
                  )}
                </>
              );

              if (row.href) {
                return (
                  <Link
                    key={row.id}
                    href={row.href}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 hover:bg-slate-50"
                  >
                    {content}
                  </Link>
                );
              }

              if (row.kind === "procedimento") {
                return (
                  <button
                    key={row.id}
                    type="button"
                    onClick={onShowPlan}
                    className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-slate-50"
                  >
                    {content}
                  </button>
                );
              }

              return (
                <div key={row.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                  {content}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {printText && (
        <article className="print-sheet hidden whitespace-pre-wrap px-8 py-10 font-serif text-[15px] leading-7 text-slate-900">
          {printText}
        </article>
      )}
    </div>
  );
}
