export function subscriptionSourceLabel(source: string | null | undefined): string {
  return ({ admin: "Azione Admin", trial: "Prova / Registrazione", store_apple: "Acquisto Apple",
    store_google: "Acquisto Google Play", store_apple_trial: "Prova Apple", store_google_trial: "Prova Google Play",
    store_apple_test: "Test Apple", store_google_test: "Test Google Play" } as Record<string, string>)[source || ""] || "Non registrata";
}

// Keep the original UTC instant when only the other date is edited.
export function subscriptionDateInput(value: string | null): string {
  return value?.split("T")[0] || "";
}

export function subscriptionDateValue(day: string, original: string | null): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) throw new Error("Data non valida");
  const value = new Date(`${day}T00:00:00.000Z`);
  if (!Number.isFinite(value.getTime()) || value.toISOString().slice(0, 10) !== day) throw new Error("Data non valida");
  return subscriptionDateInput(original) === day ? original! : value.toISOString();
}