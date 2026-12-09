"use client";

import { useState } from "react";
import { Printer } from "lucide-react";
import { BRAND } from "@/lib/branding";
import { buildDocument, formatIsoDate, todayIso } from "@/lib/documents";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import {
  PATIENT_DOCUMENT_LABELS,
  type Patient,
  type PatientDocument,
  type PatientDocumentKind,
} from "@/types/database";

const KINDS: PatientDocumentKind[] = ["atestado", "comparecimento", "declaracao"];

export function DocumentIssuer({
  patient,
  documentsError,
  onCreated,
}: {
  patient: Patient;
  documentsError: string | null;
  onCreated: (document: PatientDocument) => void;
}) {
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<PatientDocumentKind>("atestado");
  const [issuedOn, setIssuedOn] = useState(todayIso);
  const [days, setDays] = useState("");
  const [city, setCity] = useState<string>(BRAND.city);
  const [cro, setCro] = useState<string>(BRAND.cro);
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [printText, setPrintText] = useState("");

  function draftBody(
    next: Partial<{
      kind: PatientDocumentKind;
      issuedOn: string;
      days: string;
      city: string;
      cro: string;
    }> = {}
  ) {
    return buildDocument({
      kind: next.kind ?? kind,
      patientName: patient.full_name,
      cpf: patient.cpf,
      issuedOn: next.issuedOn ?? issuedOn,
      days: next.days ?? days,
      city: next.city ?? city,
      cro: next.cro ?? cro,
    });
  }

  function openEditor() {
    const today = todayIso();
    setKind("atestado");
    setIssuedOn(today);
    setDays("");
    setCity(BRAND.city);
    setCro(BRAND.cro);
    setBody(
      buildDocument({
        kind: "atestado",
        patientName: patient.full_name,
        cpf: patient.cpf,
        issuedOn: today,
        days: "",
        city: BRAND.city,
        cro: BRAND.cro,
      })
    );
    setNotice("");
    setOpen(true);
  }

  function replaceToken(source: string, previous: string, next: string) {
    if (!previous || previous === next || !source.includes(previous)) return source;
    return source.split(previous).join(next);
  }

  function patchBody(previous: string, next: string) {
    setBody((current) => replaceToken(current, previous, next));
  }

  async function generatePdf() {
    const text = body.trim();
    if (!text) return;
    setBusy(true);
    setNotice("");
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setNotice("Sessão expirada. Entre de novo para guardar o documento.");
      setBusy(false);
      return;
    }

    const title = PATIENT_DOCUMENT_LABELS[kind];
    const { data, error } = await supabase
      .from("patient_documents")
      .insert({
        user_id: user.id,
        patient_id: patient.id,
        kind,
        title,
        body: text,
        issued_on: issuedOn,
      })
      .select("*")
      .single();

    if (error) {
      const missing = /patient_documents|schema cache|does not exist/i.test(error.message);
      setNotice(
        missing
          ? "O texto vai para a impressão, mas ainda não fica no histórico. Execute supabase/migrations/009_patient_documents.sql no Supabase."
          : "Não foi possível guardar o documento. A impressão segue com o texto da tela."
      );
    } else if (data) {
      onCreated(data as PatientDocument);
    }

    setPrintText(text);
    document.body.classList.add("printing-document");
    setBusy(false);
    window.setTimeout(() => {
      window.print();
      document.body.classList.remove("printing-document");
    }, 200);
  }

  return (
    <div className="space-y-3">
      <div className="no-print flex justify-end">
        <button type="button" className="btn-primary" onClick={openEditor}>
          Emitir documento
        </button>
      </div>

      {documentsError && /patient_documents|schema cache|does not exist/i.test(documentsError) && (
        <p className="alert-banner no-print">
          Para guardar atestados no histórico, execute supabase/migrations/009_patient_documents.sql
          no SQL Editor do Supabase.
        </p>
      )}

      {notice && <p className="alert-banner no-print">{notice}</p>}

      {open && (
        <section className="rounded-lg border border-slate-200 bg-white print:hidden">
          <div className="no-print space-y-3 border-b border-slate-200 p-4">
            <div className="flex flex-wrap gap-2">
              {KINDS.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    setKind(item);
                    setBody(draftBody({ kind: item }));
                  }}
                  className={cn(
                    "rounded-md border px-3 py-2 text-sm",
                    kind === item
                      ? "border-teal-900 bg-teal-900 text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                  )}
                >
                  {PATIENT_DOCUMENT_LABELS[item]}
                </button>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-slate-700">Data</span>
                <input
                  type="date"
                  value={issuedOn}
                  onChange={(event) => {
                    const value = event.target.value;
                    patchBody(formatIsoDate(issuedOn), formatIsoDate(value));
                    setIssuedOn(value);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
                />
              </label>
              {kind === "atestado" && (
                <label className="block text-sm">
                  <span className="mb-1.5 block font-medium text-slate-700">Dias</span>
                  <input
                    value={days}
                    onChange={(event) => {
                      const value = event.target.value;
                      const previous = days.trim() || "___";
                      const next = value.trim() || "___";
                      patchBody(`necessita de ${previous} dias`, `necessita de ${next} dias`);
                      setDays(value);
                    }}
                    placeholder="___"
                    className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
                  />
                </label>
              )}
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-slate-700">Cidade</span>
                <input
                  value={city}
                  onChange={(event) => {
                    const value = event.target.value;
                    const previous = `${city.trim() || "____________"},`;
                    const next = `${value.trim() || "____________"},`;
                    patchBody(previous, next);
                    setCity(value);
                  }}
                  placeholder="Cidade da clínica"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
                />
              </label>
              <label className="block text-sm">
                <span className="mb-1.5 block font-medium text-slate-700">CRO</span>
                <input
                  value={cro}
                  onChange={(event) => {
                    const value = event.target.value;
                    const previous = cro.trim() ? `CRO ${cro.trim()}` : "CRO ________";
                    const next = value.trim() ? `CRO ${value.trim()}` : "CRO ________";
                    patchBody(previous, next);
                    setCro(value);
                  }}
                  placeholder="Número"
                  className="w-full rounded-md border border-slate-300 bg-white px-3 py-2.5 text-sm"
                />
              </label>
            </div>
            <p className="text-xs text-slate-500">
              Nome e CPF já entram no texto. A data, os dias, a cidade e o CRO também. O que você
              escrever abaixo é o que sai no PDF.
            </p>
          </div>

          <textarea
            value={body}
            onChange={(event) => setBody(event.target.value)}
            className="min-h-[22rem] w-full resize-y bg-white px-8 py-8 font-serif text-[15px] leading-7 text-slate-900 print:hidden"
          />

          <div className="no-print flex flex-wrap justify-end gap-2 border-t border-slate-200 px-4 py-3">
            <button type="button" className="btn-ghost" onClick={() => setBody(draftBody())}>
              Restaurar texto
            </button>
            <button type="button" className="btn-soft" onClick={() => setOpen(false)}>
              Fechar
            </button>
            <button type="button" className="btn-primary" disabled={busy || !body.trim()} onClick={generatePdf}>
              <Printer className="h-4 w-4" />
              {busy ? "Gerando..." : "Imprimir ou salvar PDF"}
            </button>
          </div>
        </section>
      )}

      {printText && (
        <article className="print-sheet hidden whitespace-pre-wrap px-8 py-10 font-serif text-[15px] leading-7 text-slate-900">
          {printText}
        </article>
      )}
    </div>
  );
}
