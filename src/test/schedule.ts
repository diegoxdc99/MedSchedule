import { type ScheduleInput } from '../utils/doseCalculator'
import { type Medication, createMedication } from '../utils/medications'
import { useScheduleStore } from '../store/useScheduleStore'
import i18n from '../i18n'

export const scheduleInput: ScheduleInput = {
    startDate: '2024-01-15',
    startTime: '08:00',
    intervalHours: 8,
    durationType: 'quantity',
    durationValue: 3,
}

/** Build medications with 3 doses every 8 hours, unless told otherwise. */
export function buildMedications(...items: ({ name: string } & Partial<ScheduleInput>)[]): Medication[] {
    return items.reduce<Medication[]>(
        (list, { name, ...input }) => [...list, createMedication(list, name, { ...scheduleInput, ...input })],
        []
    )
}

/** Reset the real store and language, so tests do not depend on each other. */
export async function resetSchedule(state: Partial<ReturnType<typeof useScheduleStore.getState>> = {}) {
    localStorage.clear()
    await i18n.changeLanguage('en')
    useScheduleStore.getState().clearSchedule()
    useScheduleStore.setState({ ...scheduleInput, use24h: false, theme: 'light', language: 'en', ...state })
}
