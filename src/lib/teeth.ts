export const TOOTH_GROUPS: { label: string; values: string[] }[] = [
  { label: "Superior direito", values: ["18", "17", "16", "15", "14", "13", "12", "11"] },
  { label: "Superior esquerdo", values: ["21", "22", "23", "24", "25", "26", "27", "28"] },
  { label: "Inferior esquerdo", values: ["31", "32", "33", "34", "35", "36", "37", "38"] },
  { label: "Inferior direito", values: ["41", "42", "43", "44", "45", "46", "47", "48"] },
  { label: "Região", values: ["Arcada superior", "Arcada inferior", "Boca toda"] },
];

export function toothLabel(tooth: string | null | undefined): string {
  if (!tooth) return "Sem dente";
  return tooth;
}

export const UPPER_ARCH = ["18", "17", "16", "15", "14", "13", "12", "11", "21", "22", "23", "24", "25", "26", "27", "28"];
export const LOWER_ARCH = ["48", "47", "46", "45", "44", "43", "42", "41", "31", "32", "33", "34", "35", "36", "37", "38"];

export const TOOTH_SURFACES = ["V", "M", "O", "D", "L"] as const;
export type ToothSurface = (typeof TOOTH_SURFACES)[number];

const ANTERIOR = new Set(["11", "12", "13", "21", "22", "23", "31", "32", "33", "41", "42", "43"]);

export function surfaceLabel(surface: string, tooth: string): string {
  const upper = tooth.startsWith("1") || tooth.startsWith("2");
  if (surface === "V") return "Vestibular";
  if (surface === "M") return "Mesial";
  if (surface === "D") return "Distal";
  if (surface === "O") return ANTERIOR.has(tooth) ? "Incisal" : "Oclusal";
  if (surface === "L") return upper ? "Palatina" : "Lingual";
  return surface;
}

export const TOOTH_CONDITIONS: { condition: string; procedure: string }[] = [
  { condition: "Cárie", procedure: "Restauração" },
  { condition: "Restauração", procedure: "Restauração" },
  { condition: "Canal", procedure: "Canal" },
  { condition: "Extração", procedure: "Extração" },
  { condition: "Coroa", procedure: "Prótese" },
  { condition: "Implante", procedure: "Implante" },
  { condition: "Fratura", procedure: "Restauração" },
  { condition: "Ausente", procedure: "Extração" },
  { condition: "Selante", procedure: "Outro" },
  { condition: "Prótese", procedure: "Prótese" },
];

export function procedureForCondition(condition: string): string {
  return TOOTH_CONDITIONS.find((item) => item.condition === condition)?.procedure ?? "Outro";
}

export function parseSurfaces(value: string | null | undefined): ToothSurface[] {
  if (!value) return [];
  return value
    .split(",")
    .map((part) => part.trim())
    .filter((part): part is ToothSurface =>
      (TOOTH_SURFACES as readonly string[]).includes(part)
    );
}

export function formatSurfaces(surfaces: string[]): string {
  return TOOTH_SURFACES.filter((surface) => surfaces.includes(surface)).join(",");
}

export type TreatmentLocationType =
  | "tooth"
  | "sextant"
  | "arch"
  | "soft_tissue"
  | "other";

export const LOCATION_TYPES: { value: TreatmentLocationType; label: string }[] = [
  { value: "tooth", label: "Dente" },
  { value: "sextant", label: "Sextante" },
  { value: "arch", label: "Arcada" },
  { value: "soft_tissue", label: "Tecidos moles" },
  { value: "other", label: "Outro" },
];

export const SEXTANT_OPTIONS = [
  "Sextante 1 (superior direito)",
  "Sextante 2 (superior anterior)",
  "Sextante 3 (superior esquerdo)",
  "Sextante 4 (inferior esquerdo)",
  "Sextante 5 (inferior anterior)",
  "Sextante 6 (inferior direito)",
];

export const ARCH_OPTIONS = ["Arcada superior", "Arcada inferior", "Boca toda"];

export const SOFT_TISSUE_OPTIONS = [
  "Bochechas",
  "Céu da boca",
  "Gengiva",
  "Lábio",
  "Língua",
];

export const GENERAL_PROCEDURES = [
  "Limpeza",
  "Avaliação",
  "Consulta",
  "Retorno",
  "Clareamento",
  "Ortodontia",
  "Outro",
];

export function locationTypeLabel(type: string | null | undefined): string {
  return LOCATION_TYPES.find((item) => item.value === type)?.label ?? "Dente";
}
