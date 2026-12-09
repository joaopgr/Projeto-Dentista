"use client";

import { useState } from "react";
import {
  ARCH_OPTIONS,
  GENERAL_PROCEDURES,
  LOCATION_TYPES,
  LOWER_ARCH,
  SEXTANT_OPTIONS,
  SOFT_TISSUE_OPTIONS,
  TOOTH_CONDITIONS,
  TOOTH_SURFACES,
  UPPER_ARCH,
  surfaceLabel,
  type ToothSurface,
  type TreatmentLocationType,
} from "@/lib/teeth";
import { ToothIllustration, type ToothFill } from "@/components/patients/tooth-illustration";
import { cn } from "@/lib/utils";
import type { TreatmentItemStatus } from "@/types/database";

export type ChartMark = {
  itemKey: string;
  tooth: string;
  surfaces: ToothSurface[];
  condition: string;
  status: TreatmentItemStatus;
};

export type AddPayload = {
  locationType: TreatmentLocationType;
  tooth: string;
  surfaces: ToothSurface[];
  region: string;
  condition: string;
  notes: string;
};

type FaceState = "empty" | "active" | "done";

function faceState(marks: ChartMark[], tooth: string, surface: ToothSurface): FaceState {
  const related = marks.filter(
    (mark) =>
      mark.tooth === tooth &&
      mark.surfaces.includes(surface) &&
      mark.status !== "cancelled"
  );
  if (related.some((mark) => mark.status === "planned" || mark.status === "in_progress")) {
    return "active";
  }
  if (related.some((mark) => mark.status === "done")) return "done";
  return "empty";
}

function faceClass(state: FaceState, selected: boolean): string {
  const picked = selected ? "ring-2 ring-slate-900 ring-offset-1" : "";
  if (state === "active") return cn("border-red-700 bg-red-600 text-white", picked);
  if (state === "done") return cn("border-blue-800 bg-blue-700 text-white", picked);
  if (selected) return "border-teal-900 bg-teal-800 text-white";
  return "border-slate-300 bg-white text-slate-600 hover:border-slate-500 hover:bg-slate-100";
}

function faceLetter(surface: ToothSurface, tooth: string): string {
  const upper = tooth.startsWith("1") || tooth.startsWith("2");
  const anterior = ["1", "2", "3"].includes(tooth[1] ?? "");
  if (surface === "O") return anterior ? "I" : "O";
  if (surface === "L") return upper ? "P" : "L";
  return surface;
}

function toothFill(marks: ChartMark[], tooth: string): ToothFill {
  const related = marks.filter(
    (mark) => mark.tooth === tooth && mark.status !== "cancelled"
  );
  if (related.some((mark) => mark.status === "planned" || mark.status === "in_progress")) {
    return "active";
  }
  if (related.some((mark) => mark.status === "done")) return "done";
  return "none";
}

function FaceGrid({
  tooth,
  marks,
  selected,
  interactive,
  onToggle,
}: {
  tooth: string;
  marks: ChartMark[];
  selected: Set<string>;
  interactive: boolean;
  onToggle: (tooth: string, surface: ToothSurface) => void;
}) {
  const cells: Record<ToothSurface, string> = {
    V: "col-start-2 row-start-1",
    M: "col-start-1 row-start-2",
    O: "col-start-2 row-start-2",
    D: "col-start-3 row-start-2",
    L: "col-start-2 row-start-3",
  };

  return (
    <div className="relative z-10 grid w-full grid-cols-3 grid-rows-3 gap-px">
      {TOOTH_SURFACES.map((surface) => {
        const state = faceState(marks, tooth, surface);
        const key = `${tooth}:${surface}`;
        return (
          <button
            key={surface}
            type="button"
            disabled={!interactive}
            title={`${tooth} · ${surfaceLabel(surface, tooth)}`}
            aria-label={`Dente ${tooth}, ${surfaceLabel(surface, tooth)}`}
            aria-pressed={selected.has(key)}
            onClick={() => onToggle(tooth, surface)}
            className={cn(
              "flex aspect-square w-full items-center justify-center border text-[10px] font-semibold leading-none sm:text-[11px]",
              cells[surface],
              faceClass(state, selected.has(key)),
              interactive ? "cursor-pointer" : "cursor-default opacity-80"
            )}
          >
            {faceLetter(surface, tooth)}
          </button>
        );
      })}
    </div>
  );
}

function ToothColumn({
  tooth,
  marks,
  selected,
  interactive,
  onToggle,
  onToggleTooth,
}: {
  tooth: string;
  marks: ChartMark[];
  selected: Set<string>;
  interactive: boolean;
  onToggle: (tooth: string, surface: ToothSurface) => void;
  onToggleTooth: (tooth: string) => void;
}) {
  const upper = tooth.startsWith("1") || tooth.startsWith("2");
  const fill = toothFill(marks, tooth);
  const allFaces = TOOTH_SURFACES.every((surface) => selected.has(`${tooth}:${surface}`));
  const someFaces = TOOTH_SURFACES.some((surface) => selected.has(`${tooth}:${surface}`));
  const number = (
    <span className="text-[10px] font-semibold text-slate-500">{tooth}</span>
  );
  const faces = (
    <FaceGrid
      tooth={tooth}
      marks={marks}
      selected={selected}
      interactive={interactive}
      onToggle={onToggle}
    />
  );
  const drawing = (
    <button
      type="button"
      disabled={!interactive}
      aria-label={`Marcar as 5 faces do dente ${tooth}`}
      aria-pressed={allFaces}
      title={`Dente ${tooth}: marcar as 5 faces`}
      onClick={() => onToggleTooth(tooth)}
      className={cn(
        "inline-flex max-w-full min-w-0 rounded-sm border-0 bg-transparent p-0",
        interactive ? "cursor-pointer" : "cursor-default",
        allFaces && "ring-2 ring-teal-800 ring-offset-1",
        someFaces && !allFaces && "ring-2 ring-teal-300 ring-offset-1"
      )}
    >
      <ToothIllustration tooth={tooth} fill={fill} />
    </button>
  );

  return (
    <div className="flex min-w-0 flex-1 flex-col items-center gap-0.5">
      {upper ? (
        <>
          {drawing}
          {number}
          {faces}
        </>
      ) : (
        <>
          {faces}
          {number}
          {drawing}
        </>
      )}
    </div>
  );
}

function ArchRow({
  teeth,
  marks,
  selected,
  interactive,
  onToggle,
  onToggleTooth,
}: {
  teeth: string[];
  marks: ChartMark[];
  selected: Set<string>;
  interactive: boolean;
  onToggle: (tooth: string, surface: ToothSurface) => void;
  onToggleTooth: (tooth: string) => void;
}) {
  const left = teeth.slice(0, 8);
  const right = teeth.slice(8);
  const upper = teeth[0]?.startsWith("1") || teeth[0]?.startsWith("2");

  return (
    <div
      className={cn(
        "flex w-full min-w-0 gap-0",
        upper ? "items-end" : "items-start"
      )}
    >
      <div className="flex min-w-0 flex-1">
        {left.map((tooth) => (
          <ToothColumn
            key={tooth}
            tooth={tooth}
            marks={marks}
            selected={selected}
            interactive={interactive}
            onToggle={onToggle}
            onToggleTooth={onToggleTooth}
          />
        ))}
      </div>
      <div className="w-3 shrink-0 sm:w-5" aria-hidden />
      <div className="flex min-w-0 flex-1">
        {right.map((tooth) => (
          <ToothColumn
            key={tooth}
            tooth={tooth}
            marks={marks}
            selected={selected}
            interactive={interactive}
            onToggle={onToggle}
            onToggleTooth={onToggleTooth}
          />
        ))}
      </div>
    </div>
  );
}

export function Odontogram({
  marks,
  busy,
  onAdd,
}: {
  marks: ChartMark[];
  busy: boolean;
  onAdd: (payload: AddPayload) => void;
}) {
  const [locationType, setLocationType] = useState<TreatmentLocationType>("tooth");
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [condition, setCondition] = useState("Cárie");
  const [region, setRegion] = useState("");
  const [notes, setNotes] = useState("");

  function toggle(tooth: string, surface: ToothSurface) {
    if (locationType !== "tooth") return;
    const key = `${tooth}:${surface}`;
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  }

  function toggleTooth(tooth: string) {
    if (locationType !== "tooth") return;
    const keys = TOOTH_SURFACES.map((surface) => `${tooth}:${surface}`);
    setSelected((current) => {
      const next = new Set(current);
      const allOn = keys.every((key) => next.has(key));
      keys.forEach((key) => {
        if (allOn) next.delete(key);
        else next.add(key);
      });
      return next;
    });
  }

  function groupedSelection(): { tooth: string; surfaces: ToothSurface[] }[] {
    const map = new Map<string, ToothSurface[]>();
    selected.forEach((key) => {
      const [tooth, surface] = key.split(":");
      const list = map.get(tooth) || [];
      list.push(surface as ToothSurface);
      map.set(tooth, list);
    });
    return [...map.entries()].map(([tooth, surfaces]) => ({ tooth, surfaces }));
  }

  function regionOptions(): string[] {
    if (locationType === "sextant") return SEXTANT_OPTIONS;
    if (locationType === "arch") return ARCH_OPTIONS;
    if (locationType === "soft_tissue") return SOFT_TISSUE_OPTIONS;
    return [];
  }

  function changeLocation(next: TreatmentLocationType) {
    setLocationType(next);
    setSelected(new Set());
    setRegion("");
    setNotes("");
    setCondition(next === "tooth" ? "Cárie" : "Limpeza");
  }

  function canAdd(): boolean {
    if (busy) return false;
    if (!condition.trim()) return false;
    if (locationType === "tooth") return selected.size > 0;
    if (locationType === "other") return notes.trim().length > 0 || region.trim().length > 0;
    return region.trim().length > 0;
  }

  function submit() {
    if (locationType === "tooth") {
      const groups = groupedSelection();
      for (const group of groups) {
        onAdd({
          locationType: "tooth",
          tooth: group.tooth,
          surfaces: group.surfaces,
          region: "",
          condition,
          notes: notes.trim(),
        });
      }
      setSelected(new Set());
      setNotes("");
      return;
    }

    onAdd({
      locationType,
      tooth: "",
      surfaces: [],
      region: region.trim() || (locationType === "other" ? notes.trim() : ""),
      condition,
      notes: notes.trim(),
    });
    setRegion("");
    setNotes("");
  }

  const options =
    locationType === "tooth"
      ? TOOTH_CONDITIONS.map((item) => item.condition)
      : GENERAL_PROCEDURES;

  return (
    <section className="space-y-4 rounded-lg border border-slate-200 bg-white p-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-serif text-2xl text-slate-900">Odontograma</h2>
          <p className="mt-1 text-sm text-slate-500">
            Procedimentos em dente pintam o mapa. Limpeza, arcada e tecidos
            moles entram só na lista, sem poluir as cores.
          </p>
        </div>
        <div className="flex gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 border border-red-700 bg-red-600" /> Pendente
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-3 w-3 border border-blue-800 bg-blue-700" /> Concluído
          </span>
        </div>
      </div>

      <div className={cn("w-full pb-2", locationType !== "tooth" && "opacity-60")}>
        <ArchRow
          teeth={UPPER_ARCH}
          marks={marks}
          selected={selected}
          interactive={locationType === "tooth"}
          onToggle={toggle}
          onToggleTooth={toggleTooth}
        />
        <div className="my-3 h-px w-full border-t border-dashed border-slate-300" />
        <ArchRow
          teeth={LOWER_ARCH}
          marks={marks}
          selected={selected}
          interactive={locationType === "tooth"}
          onToggle={toggle}
          onToggleTooth={toggleTooth}
        />
      </div>

      <div className="space-y-4 border-t border-slate-200 pt-4">
        <div>
          <p className="mb-2 text-sm font-medium text-slate-700">Local</p>
          <div className="flex flex-wrap gap-2">
            {LOCATION_TYPES.map((item) => (
              <label
                key={item.value}
                className={cn(
                  "cursor-pointer rounded-md border px-3 py-2 text-sm",
                  locationType === item.value
                    ? "border-teal-900 bg-teal-900 text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                )}
              >
                <input
                  type="radio"
                  className="sr-only"
                  name="location-type"
                  checked={locationType === item.value}
                  onChange={() => changeLocation(item.value)}
                />
                {item.label}
              </label>
            ))}
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {locationType !== "tooth" && locationType !== "other" && (
            <label className="block text-sm sm:col-span-1">
              <span className="mb-1.5 block font-medium text-slate-700">Região</span>
              <select
                value={region}
                onChange={(event) => setRegion(event.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
              >
                <option value="">Selecione</option>
                {regionOptions().map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
          )}

          <label className="block text-sm">
            <span className="mb-1.5 block font-medium text-slate-700">
              {locationType === "tooth" ? "Situação / procedimento" : "Procedimento"}
            </span>
            <select
              value={condition}
              onChange={(event) => setCondition(event.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
            >
              {options.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>

          <label className="block text-sm sm:col-span-2">
            <span className="mb-1.5 block font-medium text-slate-700">
              {locationType === "other" ? "Descrição" : "Observação"}
            </span>
            <textarea
              rows={2}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder={
                locationType === "other"
                  ? "Descreva o que foi feito"
                  : "Opcional"
              }
              className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
            />
          </label>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-slate-500">
            {locationType === "tooth"
              ? selected.size === 0
                ? "Clique no dente para marcar as 5 faces, ou escolha uma face."
                : `${selected.size} face(s) selecionada(s).`
              : "Este local não altera as cores do odontograma."}
          </p>
          <button
            type="button"
            className="btn-primary"
            disabled={!canAdd()}
            onClick={submit}
          >
            Adicionar
          </button>
        </div>
      </div>
    </section>
  );
}
