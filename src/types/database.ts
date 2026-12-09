export type Profile = {
  id: string;
  full_name: string;
  clinic_name: string | null;
  created_at: string;
};

export type Patient = {
  id: string;
  user_id: string;
  full_name: string;
  email: string | null;
  phone: string;
  cpf: string | null;
  birth_date: string | null;
  address: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type AppointmentStatus =
  | "scheduled"
  | "confirmed"
  | "completed"
  | "cancelled"
  | "no_show";

export type Appointment = {
  id: string;
  user_id: string;
  patient_id: string;
  scheduled_at: string;
  duration_minutes: number;
  status: AppointmentStatus;
  procedure_type: string | null;
  notes: string | null;
  confirmation_token: string;
  reminder_sent_at: string | null;
  created_at: string;
  updated_at: string;
};

export type AppointmentWithPatient = Appointment & {
  patients: Pick<Patient, "id" | "full_name" | "phone">;
};

export const APPOINTMENT_STATUS_LABELS: Record<AppointmentStatus, string> = {
  scheduled: "Agendado",
  confirmed: "Confirmado",
  completed: "Concluído",
  cancelled: "Cancelado",
  no_show: "Faltou",
};

export type TreatmentPlanStatus =
  | "draft"
  | "approved"
  | "in_progress"
  | "completed"
  | "cancelled";

export type TreatmentItemStatus = "planned" | "in_progress" | "done" | "cancelled";

export type TreatmentLocationType =
  | "tooth"
  | "sextant"
  | "arch"
  | "soft_tissue"
  | "other";

export type TreatmentPlanItem = {
  id: string;
  user_id: string;
  plan_id: string;
  procedure_type: string;
  location_type: TreatmentLocationType | null;
  tooth: string | null;
  region: string | null;
  surfaces: string | null;
  condition: string | null;
  amount: number;
  status: TreatmentItemStatus;
  notes: string | null;
  sort_order: number;
  created_at: string;
  updated_at: string;
};

export type TreatmentPlan = {
  id: string;
  user_id: string;
  patient_id: string;
  title: string;
  status: TreatmentPlanStatus;
  notes: string | null;
  payment_id: string | null;
  created_at: string;
  updated_at: string;
  treatment_plan_items?: TreatmentPlanItem[];
};

export const TREATMENT_PLAN_STATUS_LABELS: Record<TreatmentPlanStatus, string> = {
  draft: "Rascunho",
  approved: "Aprovado",
  in_progress: "Em andamento",
  completed: "Concluído",
  cancelled: "Cancelado",
};

export const TREATMENT_ITEM_STATUS_LABELS: Record<TreatmentItemStatus, string> = {
  planned: "Planejado",
  in_progress: "Em andamento",
  done: "Realizado",
  cancelled: "Cancelado",
};

export const PROCEDURE_TYPES = [
  "Consulta",
  "Limpeza",
  "Restauração",
  "Canal",
  "Extração",
  "Clareamento",
  "Ortodontia",
  "Implante",
  "Prótese",
  "Avaliação",
  "Retorno",
  "Outro",
] as const;

export type Material = {
  id: string;
  user_id: string;
  name: string;
  category: string | null;
  quantity: number;
  unit: string;
  min_quantity: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export const MATERIAL_UNITS = [
  { value: "un", label: "Unidade" },
  { value: "cx", label: "Caixa" },
  { value: "pct", label: "Pacote" },
  { value: "ml", label: "ml" },
  { value: "g", label: "g" },
  { value: "par", label: "Par" },
] as const;

export const MATERIAL_CATEGORIES = [
  "Anestésicos",
  "Descartáveis",
  "Restauradores",
  "Endodontia",
  "Próteses",
  "Ortodontia",
  "Instrumentos",
  "Higiene",
  "Medicamentos",
  "Outros",
] as const;

export function getUnitLabel(unit: string): string {
  return MATERIAL_UNITS.find((u) => u.value === unit)?.label ?? unit;
}

export function isLowStock(material: Pick<Material, "quantity" | "min_quantity">): boolean {
  return material.min_quantity > 0 && material.quantity <= material.min_quantity;
}

export function formatDurationMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  if (mins === 0) return hours === 1 ? "1 hora" : `${hours} horas`;
  return `${hours}h ${mins}min`;
}

/** Durações de 15 em 15 minutos até 6 horas */
export const DURATION_OPTIONS = Array.from({ length: (6 * 60) / 15 }, (_, i) => {
  const minutes = (i + 1) * 15;
  return { value: String(minutes), label: formatDurationMinutes(minutes) };
});

export type Payment = {
  id: string;
  user_id: string;
  patient_id: string;
  appointment_id: string | null;
  description: string;
  total_amount: number;
  payment_method: string;
  fee_percent: number;
  fee_amount: number;
  net_amount: number;
  installments_count: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
};

export type PaymentInstallment = {
  id: string;
  user_id: string;
  payment_id: string;
  installment_number: number;
  amount: number;
  due_date: string;
  paid_at: string | null;
  status: "pending" | "paid" | "cancelled";
  created_at: string;
  updated_at: string;
};

export type PaymentWithDetails = Payment & {
  patients: Pick<Patient, "id" | "full_name">;
  payment_installments: PaymentInstallment[];
};

export type PatientDocumentKind = "atestado" | "comparecimento" | "declaracao";

export type PatientDocument = {
  id: string;
  user_id: string;
  patient_id: string;
  kind: PatientDocumentKind;
  title: string;
  body: string;
  issued_on: string;
  created_at: string;
};

export const PATIENT_DOCUMENT_LABELS: Record<PatientDocumentKind, string> = {
  atestado: "Atestado odontológico",
  comparecimento: "Comprovante de comparecimento",
  declaracao: "Declaração",
};

export const INSTALLMENT_STATUS_LABELS = {
  pending: "Pendente",
  paid: "Recebido",
  cancelled: "Cancelado",
} as const;
