/** Etykieta pracodawcy w UI: systemowy `self` → i18n; pusty → dash; inaczej name z API. */
export function displayEmployerLabel(
  employerName: string,
  employerIsSystem: boolean,
  ownProject: string,
  dash: string,
): string {
  if (employerIsSystem) {
    return ownProject;
  }
  return employerName === "" ? dash : employerName;
}

/** Jak displayEmployerLabel, ale bez dash — puste gdy brak pracodawcy (np. subtitle). */
export function employerSubtitleLabel(
  employerName: string,
  employerIsSystem: boolean,
  ownProject: string,
): string {
  if (employerIsSystem) {
    return ownProject;
  }
  return employerName;
}
