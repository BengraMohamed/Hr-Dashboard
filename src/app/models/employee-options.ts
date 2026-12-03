export const EMPLOYMENT_TYPES = [
  { value: 'CDI', label: 'CDI' },
  { value: 'CDD', label: 'CDD' },
  { value: 'INTERIM', label: 'Intérim' },
  { value: 'ANAPEC_IDMAJ', label: 'Contrat ANAPEC – IDMAJ' },
  { value: 'STAGE', label: 'Stage' },
  { value: 'STAGE_PRE_EMBAUCHE', label: 'Stage pré-embauche' },
  { value: 'STAGE_PFE', label: 'Stage PFE' },
  { value: 'CONTRAT_MISSION', label: 'Contrat de mission' }
] as const;

export const SALARY_STATUSES = [
  { value: 'SALAIRE_BRUT', label: 'Salaire brut' },
  { value: 'SALAIRE_NET', label: 'Salaire net' },
  { value: 'SALAIRE_FIXE', label: 'Salaire fixe' },
  { value: 'SALAIRE_VARIABLE', label: 'Salaire variable' },
  { value: 'SALAIRE_MENSUEL', label: 'Salaire mensuel' },
  { value: 'SALAIRE_JOURNALIER', label: 'Salaire journalier' },
  { value: 'SALAIRE_HORAIRE', label: 'Salaire horaire' },
  { value: 'SMIG', label: 'SMIG' },
  { value: 'SMAG', label: 'SMAG' },
  { value: 'COMMISSION', label: 'Rémunération à la commission' },
  { value: 'REMUNERATION_MIXTE', label: 'Rémunération mixte' },
  { value: 'STAGE_REMUNERE', label: 'Stage rémunéré' },
  { value: 'STAGE_NON_REMUNERE', label: 'Stage non rémunéré' }
] as const;

export type EmploymentType = (typeof EMPLOYMENT_TYPES)[number]['value'];
export type SalaryStatus = (typeof SALARY_STATUSES)[number]['value'];

// يرجع الاسم الجميل من القيمة التقنية
export function labelOf(
  list: readonly { value: string; label: string }[],
  value: string
): string {
  return list.find(o => o.value === value)?.label ?? value;
}