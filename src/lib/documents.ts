import { BRAND } from "@/lib/branding";
import { formatCPF } from "@/lib/utils";
import type { PatientDocumentKind } from "@/types/database";

export function todayIso(): string {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

export function formatIsoDate(iso: string): string {
  const [year, month, day] = iso.split("-");
  if (!year || !month || !day) return iso;
  return `${day}/${month}/${year}`;
}

export function documentHeading(kind: PatientDocumentKind): string {
  if (kind === "atestado") return "ATESTADO ODONTOLÓGICO";
  if (kind === "comparecimento") return "COMPROVANTE DE COMPARECIMENTO";
  return "DECLARAÇÃO";
}

type Draft = {
  kind: PatientDocumentKind;
  patientName: string;
  cpf: string | null;
  issuedOn: string;
  days: string;
  city: string;
  cro: string;
};

export function buildDocument(draft: Draft): string {
  const name = draft.patientName.trim() || "o(a) paciente";
  const cpf = draft.cpf?.trim() ? formatCPF(draft.cpf) : "não informado";
  const date = formatIsoDate(draft.issuedOn);
  const city = draft.city.trim() || "____________";
  const days = draft.days.trim() || "___";
  const cro = draft.cro.trim() ? `CRO ${draft.cro.trim()}` : "CRO ________";
  const signature = [BRAND.dentist, cro, BRAND.name].join("\n");
  const who = `o(a) Sr(a) ${name}, identidade ou CPF ${cpf}`;

  if (draft.kind === "atestado") {
    return [
      documentHeading(draft.kind),
      "",
      `Atesto para os devidos fins, a pedido, que ${who}, necessita de ${days} dias de afastamento do trabalho por motivo de doença.`,
      "",
      `${city}, ${date}`,
      "",
      signature,
    ].join("\n");
  }

  if (draft.kind === "comparecimento") {
    return [
      documentHeading(draft.kind),
      "",
      `Declaro para os devidos fins que ${who}, compareceu nesta clínica no dia ${date}, para atendimento odontológico.`,
      "",
      `${city}, ${date}`,
      "",
      signature,
    ].join("\n");
  }

  return [
    documentHeading(draft.kind),
    "",
    `Declaro para os devidos fins que ${who}, esteve sob meus cuidados odontológicos.`,
    "",
    `${city}, ${date}`,
    "",
    signature,
  ].join("\n");
}
