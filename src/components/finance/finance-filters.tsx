"use client";

import { usePathname, useRouter } from "next/navigation";
import { PAYMENT_METHODS } from "@/lib/finance";

type Props = {
  de: string;
  ate: string;
  procedimento: string;
  forma: string;
  situacao: string;
  procedures: string[];
};

const fieldClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800";

export function FinanceFilters({
  de,
  ate,
  procedimento,
  forma,
  situacao,
  procedures,
}: Props) {
  const router = useRouter();
  const pathname = usePathname();
  const current = { de, ate, procedimento, forma, situacao };
  const active = Object.values(current).some(Boolean);

  function update(key: keyof typeof current, value: string) {
    const next = { ...current, [key]: value };
    const params = new URLSearchParams();
    for (const [name, item] of Object.entries(next)) {
      if (item) params.set(name, item);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname, { scroll: false });
  }

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      <div className="mb-3 flex items-center justify-between gap-3">
        <p className="text-sm font-medium text-slate-700">Filtros</p>
        {active && (
          <button
            type="button"
            onClick={() => router.push(pathname, { scroll: false })}
            className="text-sm font-medium text-teal-700 hover:underline"
          >
            Limpar
          </button>
        )}
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-slate-600">De</span>
          <input
            type="date"
            className={fieldClass}
            value={de}
            onChange={(e) => update("de", e.target.value)}
          />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-slate-600">Até</span>
          <input
            type="date"
            className={fieldClass}
            value={ate}
            onChange={(e) => update("ate", e.target.value)}
          />
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-slate-600">Procedimento</span>
          <select
            className={fieldClass}
            value={procedimento}
            onChange={(e) => update("procedimento", e.target.value)}
          >
            <option value="">Todos</option>
            {procedures.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-slate-600">Forma de pagamento</span>
          <select className={fieldClass} value={forma} onChange={(e) => update("forma", e.target.value)}>
            <option value="">Todas</option>
            {PAYMENT_METHODS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1.5 text-sm">
          <span className="font-medium text-slate-600">Situação</span>
          <select
            className={fieldClass}
            value={situacao}
            onChange={(e) => update("situacao", e.target.value)}
          >
            <option value="">Todas</option>
            <option value="pendente">Pendente</option>
            <option value="parcial">Parcial</option>
            <option value="quitado">Quitado</option>
          </select>
        </label>
      </div>
    </div>
  );
}
