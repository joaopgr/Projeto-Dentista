"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, Pencil, Trash2, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  Odontogram,
  type AddPayload,
  type ChartMark,
} from "@/components/patients/odontogram";
import {
  GENERAL_PROCEDURES,
  TOOTH_CONDITIONS,
  formatSurfaces,
  locationTypeLabel,
  parseSurfaces,
  procedureForCondition,
  surfaceLabel,
  type TreatmentLocationType,
} from "@/lib/teeth";
import { formatCurrency, parseMoneyInput } from "@/lib/utils";
import { MoneyInput } from "@/components/ui/money-input";
import { Button } from "@/components/ui/form";
import {
  TREATMENT_ITEM_STATUS_LABELS,
  type TreatmentItemStatus,
  type TreatmentPlan,
} from "@/types/database";

type DraftItem = {
  key: string;
  procedure_type: string;
  location_type: TreatmentLocationType;
  tooth: string;
  region: string;
  surfaces: string;
  condition: string;
  notes: string;
  amount: string;
  status: TreatmentItemStatus;
};

type DraftPlan = {
  id: string;
  title: string;
  status: TreatmentPlan["status"];
  notes: string;
  payment_id: string | null;
  items: DraftItem[];
};

type RowRef = {
  planId: string;
  item: DraftItem;
};

function toDrafts(plans: TreatmentPlan[]): DraftPlan[] {
  return plans.map((plan) => ({
    id: plan.id,
    title: plan.title,
    status: plan.status,
    notes: plan.notes || "",
    payment_id: plan.payment_id,
    items: [...(plan.treatment_plan_items || [])]
      .sort((a, b) => a.sort_order - b.sort_order)
      .map((item) => ({
        key: item.id,
        procedure_type: item.procedure_type,
        location_type: (item.location_type || "tooth") as TreatmentLocationType,
        tooth: item.tooth || "",
        region: item.region || "",
        surfaces: item.surfaces || "",
        condition: item.condition || "",
        notes: item.notes || "",
        amount: Number(item.amount) > 0 ? formatCurrency(Number(item.amount)) : "",
        status: item.status,
      })),
  }));
}

function planTotal(items: DraftItem[]): number {
  return items
    .filter((item) => item.status !== "cancelled")
    .reduce((sum, item) => sum + parseMoneyInput(item.amount), 0);
}

function localLabel(item: DraftItem): string {
  if (item.location_type === "tooth") {
    if (!item.tooth) return "Dente";
    const faces = parseSurfaces(item.surfaces);
    if (!faces.length) return `Dente ${item.tooth}`;
    return `Dente ${item.tooth} (${faces.join("-")})`;
  }
  if (item.region) return `${locationTypeLabel(item.location_type)} · ${item.region}`;
  return locationTypeLabel(item.location_type);
}

function statusLabel(status: TreatmentItemStatus): string {
  if (status === "done") return "Concluído";
  if (status === "cancelled") return "Cancelado";
  return "Pendente";
}

export function TreatmentPlansPanel({
  patientId,
  plans,
  loadError,
}: {
  patientId: string;
  plans: TreatmentPlan[];
  loadError: string | null;
}) {
  const router = useRouter();
  const [drafts, setDrafts] = useState<DraftPlan[]>(() => toDrafts(plans));
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [editingKey, setEditingKey] = useState<string | null>(null);
  const [editForm, setEditForm] = useState({
    condition: "Cárie",
    amount: "",
    notes: "",
  });

  const signature = useMemo(
    () =>
      plans
        .map(
          (plan) =>
            `${plan.id}:${plan.updated_at}:${plan.payment_id}:${(plan.treatment_plan_items || [])
              .map((item) => item.id + item.updated_at)
              .join(",")}`
        )
        .join("|"),
    [plans]
  );

  const [seen, setSeen] = useState(signature);
  if (signature !== seen) {
    setSeen(signature);
    setDrafts(toDrafts(plans));
  }

  const rows: RowRef[] = drafts.flatMap((plan) =>
    plan.items
      .filter((item) => item.status !== "cancelled")
      .map((item) => ({ planId: plan.id, item }))
  );

  const activePlan = drafts.find((plan) => plan.status !== "cancelled") || drafts[0] || null;
  const total = activePlan ? planTotal(activePlan.items) : 0;
  const paymentHref = activePlan?.payment_id
    ? `/financeiro/${activePlan.payment_id}`
    : null;

  async function savePlan(plan: DraftPlan): Promise<boolean> {
    setError("");
    setBusyId(plan.id);
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError("Sessão expirada.");
      setBusyId(null);
      return false;
    }

    const { error: planError } = await supabase
      .from("treatment_plans")
      .update({
        title: plan.title.trim() || "Plano de tratamento",
        status: plan.status === "cancelled" ? "draft" : plan.status,
        notes: plan.notes.trim() || null,
      })
      .eq("id", plan.id);

    if (planError) {
      setError("Não foi possível salvar o plano.");
      setBusyId(null);
      return false;
    }

    const { error: deleteError } = await supabase
      .from("treatment_plan_items")
      .delete()
      .eq("plan_id", plan.id);

    if (deleteError) {
      setError("Não foi possível atualizar os procedimentos.");
      setBusyId(null);
      return false;
    }

    if (plan.items.length > 0) {
      const { error: itemsError } = await supabase.from("treatment_plan_items").insert(
        plan.items.map((item, index) => ({
          user_id: user.id,
          plan_id: plan.id,
          procedure_type: item.procedure_type,
          location_type: item.location_type,
          tooth: item.tooth || null,
          region: item.region || null,
          surfaces: item.surfaces || null,
          condition: item.condition || null,
          notes: item.notes || null,
          amount: parseMoneyInput(item.amount),
          status: item.status,
          sort_order: index,
        }))
      );

      if (itemsError) {
        setError(
          /column|schema cache|surfaces|condition|location_type|region/i.test(
            itemsError.message
          )
            ? "Falta atualizar o banco. Execute supabase/migrations/007_odontogram.sql e 008_treatment_location.sql no Supabase. Se o plano ainda não existir, execute antes o 006_treatment_plans.sql."
            : "Não foi possível salvar os procedimentos."
        );
        setBusyId(null);
        return false;
      }
    }

    setBusyId(null);
    router.refresh();
    return true;
  }

  async function ensureOpenPlan(): Promise<DraftPlan | null> {
    const existing = drafts.find((plan) => plan.status !== "cancelled");
    if (existing) return existing;

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError("Sessão expirada.");
      return null;
    }

    const { data, error: insertError } = await supabase
      .from("treatment_plans")
      .insert({
        user_id: user.id,
        patient_id: patientId,
        title: "Plano de tratamento",
        status: "draft",
      })
      .select("id")
      .single();

    if (insertError || !data) {
      setError(
        insertError?.message.includes("treatment_plans")
          ? "Execute a migração 006_treatment_plans.sql no Supabase."
          : "Não foi possível criar o plano."
      );
      return null;
    }

    const draft: DraftPlan = {
      id: data.id,
      title: "Plano de tratamento",
      status: "draft",
      notes: "",
      payment_id: null,
      items: [],
    };
    setDrafts((current) => [draft, ...current.filter((plan) => plan.id !== draft.id)]);
    return draft;
  }

  async function addFromChart(payload: AddPayload) {
    setError("");
    setBusyId("chart");
    const plan = await ensureOpenPlan();
    if (!plan) {
      setBusyId(null);
      return;
    }

    const items = plan.items.map((item) => ({ ...item }));
    const procedure =
      payload.locationType === "tooth"
        ? procedureForCondition(payload.condition)
        : payload.condition;

    if (payload.locationType === "tooth") {
      const open = items.find(
        (item) =>
          item.location_type === "tooth" &&
          item.tooth === payload.tooth &&
          item.condition === payload.condition &&
          (item.status === "planned" || item.status === "in_progress")
      );
      if (open) {
        open.surfaces = formatSurfaces([
          ...parseSurfaces(open.surfaces),
          ...payload.surfaces,
        ]);
        open.procedure_type = procedure;
        if (payload.notes) open.notes = payload.notes;
      } else {
        items.push({
          key: crypto.randomUUID(),
          procedure_type: procedure,
          location_type: "tooth",
          tooth: payload.tooth,
          region: "",
          surfaces: formatSurfaces(payload.surfaces),
          condition: payload.condition,
          notes: payload.notes,
          amount: "",
          status: "planned",
        });
      }
    } else {
      items.push({
        key: crypto.randomUUID(),
        procedure_type: procedure,
        location_type: payload.locationType,
        tooth: "",
        region: payload.region,
        surfaces: "",
        condition: payload.condition,
        notes: payload.notes,
        amount: "",
        status: "planned",
      });
    }

    const next = { ...plan, items };
    setDrafts((current) => current.map((row) => (row.id === plan.id ? next : row)));
    await savePlan(next);
  }

  async function withPlanItem(
    planId: string,
    key: string,
    mapItem: (item: DraftItem) => DraftItem | null
  ) {
    const plan = drafts.find((row) => row.id === planId);
    if (!plan) return;
    const items = plan.items
      .map((item) => (item.key === key ? mapItem(item) : item))
      .filter((item): item is DraftItem => item !== null);
    const next = { ...plan, items };
    setDrafts((current) => current.map((row) => (row.id === planId ? next : row)));
    await savePlan(next);
  }

  async function completeItem(planId: string, key: string) {
    await withPlanItem(planId, key, (item) => ({ ...item, status: "done" }));
  }

  async function deleteItem(planId: string, key: string) {
    setEditingKey(null);
    await withPlanItem(planId, key, () => null);
  }

  function startEdit(item: DraftItem) {
    setEditingKey(item.key);
    setEditForm({
      condition: item.condition || item.procedure_type || "Cárie",
      amount: item.amount,
      notes: item.notes,
    });
  }

  async function saveEdit(planId: string, key: string, locationType: TreatmentLocationType) {
    await withPlanItem(planId, key, (item) => ({
      ...item,
      condition: editForm.condition,
      procedure_type:
        locationType === "tooth"
          ? procedureForCondition(editForm.condition)
          : editForm.condition,
      amount: editForm.amount,
      notes: editForm.notes,
    }));
    setEditingKey(null);
  }

  async function launchPayment() {
    const plan = await ensureOpenPlan();
    if (!plan) return;
    const value = planTotal(plan.items);
    if (value <= 0) {
      setError("Informe o valor nos procedimentos antes de gerar o lançamento.");
      return;
    }
    const saved = await savePlan(plan);
    if (!saved) return;
    const params = new URLSearchParams({
      paciente: patientId,
      plano: plan.id,
      valor: String(Math.round(value * 100)),
      descricao: plan.title.trim() || "Plano de tratamento",
    });
    router.push(`/financeiro/novo?${params.toString()}`);
  }

  const chartMarks: ChartMark[] = drafts.flatMap((plan) =>
    plan.items
      .filter(
        (item) =>
          item.location_type === "tooth" &&
          item.tooth &&
          item.status !== "cancelled"
      )
      .map((item) => ({
        itemKey: item.key,
        tooth: item.tooth,
        surfaces: parseSurfaces(item.surfaces),
        condition: item.condition || item.procedure_type,
        status: item.status,
      }))
  );

  if (loadError) {
    const missingTable = /treatment_plans|schema cache|does not exist/i.test(loadError);
    return (
      <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-950">
        {missingTable
          ? "O plano de tratamento ainda não está no banco. No Supabase, abra o SQL Editor e execute o arquivo supabase/migrations/006_treatment_plans.sql."
          : loadError}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {error && (
        <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </p>
      )}

      <Odontogram marks={chartMarks} busy={busyId !== null} onAdd={addFromChart} />

      <section className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
          <div>
            <h3 className="font-medium text-slate-900">Tratamento</h3>
            <p className="text-xs text-slate-500">
              Linhas do atendimento. Só o local Dente pinta o odontograma.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-slate-600">
              Total{" "}
              <span className="font-serif text-lg text-slate-900">
                {formatCurrency(total)}
              </span>
            </p>
            {paymentHref ? (
              <Link href={paymentHref} className="btn-soft">
                Ver lançamento
              </Link>
            ) : (
              <Button
                type="button"
                loading={busyId !== null}
                disabled={total <= 0}
                onClick={launchPayment}
              >
                Gerar lançamento
              </Button>
            )}
          </div>
        </div>

        {!rows.length ? (
          <p className="px-4 py-10 text-center text-sm text-slate-500">
            Nenhum procedimento ainda. Escolha o local, descreva e clique em
            Adicionar.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3 font-medium">Ações</th>
                  <th className="px-4 py-3 font-medium">Local</th>
                  <th className="px-4 py-3 font-medium">Situação</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Valor</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map(({ planId, item }) => {
                  const editing = editingKey === item.key;
                  const options =
                    item.location_type === "tooth"
                      ? TOOTH_CONDITIONS.map((option) => option.condition)
                      : GENERAL_PROCEDURES;
                  return (
                    <tr key={item.key} className="align-top">
                      <td className="px-4 py-3">
                        {editing ? (
                          <div className="flex gap-1">
                            <button
                              type="button"
                              className="icon-btn text-teal-800"
                              title="Salvar"
                              disabled={busyId !== null}
                              onClick={() =>
                                saveEdit(planId, item.key, item.location_type)
                              }
                            >
                              <Check className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn"
                              title="Cancelar"
                              onClick={() => setEditingKey(null)}
                            >
                              <X className="h-4 w-4" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex gap-1">
                            {item.status !== "done" && (
                              <button
                                type="button"
                                className="icon-btn text-teal-800"
                                title="Concluir"
                                disabled={busyId !== null}
                                onClick={() => completeItem(planId, item.key)}
                              >
                                <Check className="h-4 w-4" />
                              </button>
                            )}
                            <button
                              type="button"
                              className="icon-btn"
                              title="Editar"
                              disabled={busyId !== null}
                              onClick={() => startEdit(item)}
                            >
                              <Pencil className="h-4 w-4" />
                            </button>
                            <button
                              type="button"
                              className="icon-btn text-red-700"
                              title="Excluir"
                              disabled={busyId !== null}
                              onClick={() => deleteItem(planId, item.key)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-900">
                        <p className="font-medium">{localLabel(item)}</p>
                        {item.location_type === "tooth" &&
                          !!parseSurfaces(item.surfaces).length && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {parseSurfaces(item.surfaces)
                                .map((surface) => surfaceLabel(surface, item.tooth))
                                .join(", ")}
                            </p>
                          )}
                        {item.notes && (
                          <p className="mt-1 text-xs text-slate-500">{item.notes}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-900">
                        {editing ? (
                          <div className="space-y-2">
                            <select
                              value={editForm.condition}
                              onChange={(event) =>
                                setEditForm((current) => ({
                                  ...current,
                                  condition: event.target.value,
                                }))
                              }
                              className="w-full min-w-40 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
                            >
                              {options.map((option) => (
                                <option key={option} value={option}>
                                  {option}
                                </option>
                              ))}
                            </select>
                            <textarea
                              rows={2}
                              value={editForm.notes}
                              onChange={(event) =>
                                setEditForm((current) => ({
                                  ...current,
                                  notes: event.target.value,
                                }))
                              }
                              placeholder="Observação"
                              className="w-full min-w-40 rounded-md border border-slate-300 bg-white px-2 py-1.5 text-sm"
                            />
                          </div>
                        ) : (
                          item.condition || item.procedure_type
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={
                            item.status === "done"
                              ? "rounded-md bg-blue-50 px-2 py-1 text-xs font-medium text-blue-800"
                              : "rounded-md bg-red-50 px-2 py-1 text-xs font-medium text-red-700"
                          }
                        >
                          {statusLabel(item.status)}
                        </span>
                        <span className="sr-only">
                          {TREATMENT_ITEM_STATUS_LABELS[item.status]}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-slate-900">
                        {editing ? (
                          <div className="w-36">
                            <MoneyInput
                              value={editForm.amount}
                              onChange={(value) =>
                                setEditForm((current) => ({ ...current, amount: value }))
                              }
                            />
                          </div>
                        ) : item.amount ? (
                          item.amount
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
