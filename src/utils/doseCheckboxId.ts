/** Id of the checkbox of a dose, which also identifies the dose in the whole schedule. */
export function getDoseCheckboxId(medicationId: string, doseId: string): string {
    return `${medicationId}-${doseId}`
}
