/** Wewnętrzna nazwa rekordu systemowego w DB (nie etykieta UI). */
export const SYSTEM_SELF_EMPLOYER_NAME = "self" as const;

/** Stała etykieta prezentacyjna systemowego `self` (UI / Sheets). */
export const SELF_EMPLOYER_PRESENTATION_LABEL = "projekt własny" as const;

export type EmployerForPresentation = {
  isSystem: boolean;
  name: string;
};

/**
 * `null` / brak employerа → `""` (UI: „—”; Sheets: puste).
 * `isSystem` → „projekt własny”.
 * inaczej → `name` z DB.
 */
export function employerPresentationLabel(
  employer: EmployerForPresentation | null | undefined,
): string {
  if (!employer) {
    return "";
  }
  if (employer.isSystem) {
    return SELF_EMPLOYER_PRESENTATION_LABEL;
  }
  return employer.name;
}
