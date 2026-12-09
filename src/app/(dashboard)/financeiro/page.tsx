import Link from "next/link";
import { format } from "date-fns";
import { DollarSign, Plus, TrendingDown, TrendingUp } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { settleDueInstallments } from "@/lib/finance-settle";
import { FinanceFilters } from "@/components/finance/finance-filters";
import { Card } from "@/components/ui/card";
import { getPaymentMethodLabel, PAYMENT_METHODS } from "@/lib/finance";
import { formatCurrency, normalizeRelation } from "@/lib/utils";
import { PROCEDURE_TYPES, type PaymentInstallment } from "@/types/database";

type FinanceSearch = {
  de?: string;
  ate?: string;
  procedimento?: string;
  forma?: string;
  situacao?: string;
};

export default async function FinanceiroPage({
  searchParams,
}: {
  searchParams: Promise<FinanceSearch>;
}) {
  const params = await searchParams;
  const de = /^\d{4}-\d{2}-\d{2}$/.test(params.de ?? "") ? params.de! : "";
  const ate = /^\d{4}-\d{2}-\d{2}$/.test(params.ate ?? "") ? params.ate! : "";
  const procedimento = params.procedimento?.trim() ?? "";
  const forma = PAYMENT_METHODS.some((item) => item.value === params.forma) ? params.forma! : "";
  const situacao = ["pendente", "parcial", "quitado"].includes(params.situacao ?? "")
    ? params.situacao!
    : "";
  const hasRange = Boolean(de || ate);
  const hasFilter = Boolean(hasRange || procedimento || forma || situacao);

  const supabase = await createClient();
  await settleDueInstallments(supabase);

  const now = new Date();
  const thisMonth = monthKey(now.toISOString());

  const { data: payments } = await supabase
    .from("payments")
    .select("*, patients(id, full_name), payment_installments(*)")
    .order("created_at", { ascending: false });

  const rows = payments ?? [];
  const procedures = Array.from(
    new Set([...PROCEDURE_TYPES, ...rows.map((row) => row.description).filter(Boolean)])
  ).sort((a, b) => a.localeCompare(b, "pt-BR"));

  const matched = rows.filter((row) => {
    if (procedimento && row.description !== procedimento) return false;
    if (forma && row.payment_method !== forma) return false;
    if (situacao && paymentSituation(row.payment_installments ?? []) !== situacao) return false;
    return true;
  });
  const inRangeRows = hasRange
    ? matched.filter((row) => inRange(row.created_at, de, ate))
    : matched;
  const listed = hasFilter ? inRangeRows : matched.slice(0, 20);
  const installments = matched.flatMap(
    (row) => (row.payment_installments ?? []) as PaymentInstallment[]
  );
  const receivedTotal = installments
    .filter((item) => item.status === "paid" && (!hasRange || (item.paid_at && inRange(item.paid_at, de, ate))))
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const pendingTotal = installments
    .filter((item) => item.status === "pending" && (!hasRange || inRange(item.due_date, de, ate)))
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const receivedThisMonth = installments
    .filter((item) => item.status === "paid" && item.paid_at && monthKey(item.paid_at) === thisMonth)
    .reduce((sum, item) => sum + Number(item.amount), 0);
  const listedNet = listed.reduce((sum, row) => sum + Number(row.net_amount), 0);

  const pendingList = matched
    .flatMap((row) =>
      ((row.payment_installments ?? []) as PaymentInstallment[])
        .filter((item) => item.status === "pending" && (!hasRange || inRange(item.due_date, de, ate)))
        .map((item) => ({ item, payment: row }))
    )
    .sort((a, b) => a.item.due_date.localeCompare(b.item.due_date))
    .slice(0, 8);

  const periodLabel = describePeriod(de, ate);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="page-title">Financeiro</h1>
          <p className="page-subtitle">{periodLabel}</p>
        </div>
        <Link href="/financeiro/novo" className="btn-primary">
          <Plus className="h-4 w-4" />
          Novo lançamento
        </Link>
      </div>

      <FinanceFilters
        de={de}
        ate={ate}
        procedimento={procedimento}
        forma={forma}
        situacao={situacao}
        procedures={procedures}
      />

      <div className="info-banner">
        Parcelas com vencimento no dia ou antes de hoje são contabilizadas
        automaticamente em <strong>Recebidos</strong>. Ex.: 10x de R$ 100 — ao
        chegar 01/07, R$ 100 sai de &quot;a receber&quot; e entra em recebidos.
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <FinanceStat
          icon={<TrendingUp className="h-5 w-5" />}
          label={hasRange ? "Recebido no período" : "Total recebido"}
          value={formatCurrency(receivedTotal)}
          variant="teal"
        />
        <FinanceStat
          icon={<TrendingDown className="h-5 w-5" />}
          label={hasRange ? "A receber no período" : "A receber"}
          value={formatCurrency(pendingTotal)}
          variant="slate"
        />
        <FinanceStat
          icon={<DollarSign className="h-5 w-5" />}
          label={hasRange ? "Líquido dos lançamentos" : "Recebido este mês"}
          value={formatCurrency(hasRange ? listedNet : receivedThisMonth)}
          variant="blue"
        />
      </div>

      {pendingList.length > 0 && (
        <Card>
          <h2 className="mb-4 font-semibold text-slate-900">Próximos recebimentos</h2>
          <ul className="divide-y divide-slate-100">
            {pendingList.map(({ item, payment }) => {
              const patient = normalizeRelation(payment.patients) as { full_name?: string } | null;
              return (
                <li key={item.id} className="list-row">
                  <div>
                    <p className="font-medium text-slate-900">
                      {payment.description} — {patient?.full_name}
                    </p>
                    <p className="text-sm text-slate-500">
                      Parcela {item.installment_number} · Vence{" "}
                      {format(new Date(item.due_date + "T12:00:00"), "dd/MM/yyyy")}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="font-semibold text-slate-900">
                      {formatCurrency(Number(item.amount))}
                    </span>
                    <Link
                      href={`/financeiro/${item.payment_id}`}
                      className="text-sm text-teal-600 hover:underline"
                    >
                      Ver
                    </Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </Card>
      )}

      <Card>
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold text-slate-900">
            {hasFilter ? "Lançamentos" : "Lançamentos recentes"}
          </h2>
          <p className="text-sm text-slate-500">
            {listed.length} lançamento(s)
            {!hasFilter && matched.length > 20 ? " · mostrando os 20 mais recentes" : ""}
          </p>
        </div>
        {!listed.length ? (
          <p className="py-8 text-center text-sm text-slate-500">
            {hasFilter
              ? "Nenhum lançamento com esses filtros."
              : "Nenhum lançamento financeiro ainda."}
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 text-slate-500">
                <tr>
                  <th className="pb-2 font-medium">Paciente</th>
                  <th className="pb-2 font-medium">Procedimento</th>
                  <th className="pb-2 font-medium">Pagamento</th>
                  <th className="pb-2 font-medium">Líquido</th>
                  <th className="pb-2 font-medium">Status</th>
                  <th className="pb-2 font-medium"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {listed.map((p) => {
                  const insts = p.payment_installments ?? [];
                  const paid = insts.filter((i: { status: string }) => i.status === "paid").length;
                  const total = insts.length;
                  const patient = normalizeRelation(p.patients);
                  const status =
                    paid === total
                      ? "Quitado"
                      : paid > 0
                        ? "Parcial"
                        : "Pendente";

                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <td className="py-3 font-medium">{patient?.full_name}</td>
                      <td className="py-3">{p.description}</td>
                      <td className="py-3">{getPaymentMethodLabel(p.payment_method)}</td>
                      <td className="py-3 font-medium">
                        {formatCurrency(Number(p.net_amount))}
                      </td>
                      <td className="py-3">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                          {status} ({paid}/{total})
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <Link href={`/financeiro/${p.id}`} className="text-teal-600 hover:underline">
                          Detalhes
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function monthKey(iso: string) {
  return dayKey(iso).slice(0, 7);
}

function dayKey(iso: string) {
  const date = new Date(iso.includes("T") ? iso : `${iso}T12:00:00`);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function inRange(iso: string, from: string, to: string) {
  const day = dayKey(iso);
  if (from && day < from) return false;
  if (to && day > to) return false;
  return true;
}

function describePeriod(from: string, to: string) {
  const label = (iso: string) => format(new Date(`${iso}T12:00:00`), "dd/MM/yyyy");
  if (from && to) return `${label(from)} até ${label(to)}`;
  if (from) return `A partir de ${label(from)}`;
  if (to) return `Até ${label(to)}`;
  return "Todos os períodos";
}

function paymentSituation(installments: PaymentInstallment[]) {
  const paid = installments.filter((item) => item.status === "paid").length;
  if (installments.length > 0 && paid === installments.length) return "quitado";
  if (paid > 0) return "parcial";
  return "pendente";
}

function FinanceStat({
  icon,
  label,
  value,
  variant,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  variant: "teal" | "slate" | "blue";
}) {
  const accents = {
    teal: "text-teal-800",
    slate: "text-slate-500",
    blue: "text-slate-500",
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white p-5">
      <div className={`mb-3 ${accents[variant]}`}>{icon}</div>
      <p className="text-xs uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 font-serif text-2xl text-slate-900">{value}</p>
    </div>
  );
}
