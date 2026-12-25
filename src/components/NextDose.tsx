import { addDays, isSameDay } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import { type TimelineEntry, getNextDose } from '../utils/medications'
import { formatDay, formatTime } from '../utils/dateFormat'

interface NextDoseProps {
    timeline: TimelineEntry[]
    now: Date
}

/** The dose to take now or next, which is what most visits are for. */
export default function NextDose({ timeline, now }: NextDoseProps) {
    const { t, i18n } = useTranslation()
    const use24h = useScheduleStore((s) => s.use24h)
    const toggleDoseTaken = useScheduleStore((s) => s.toggleDoseTaken)

    const { next, missedCount } = getNextDose(timeline, now)
    const missed = missedCount > 0 && t('schedule.missed', { count: missedCount })

    if (!next) {
        return (
            <p className="bg-band px-4 py-4 font-semibold text-white sm:px-6" data-testid="next-dose">
                {missed || t('schedule.allTaken')}
            </p>
        )
    }

    const { medication, dose } = next
    let title = t('schedule.nextDose', { day: formatDay(dose.dateTime, i18n.language, now) })
    if (isSameDay(dose.dateTime, now)) title = t('schedule.nextDoseToday')
    else if (isSameDay(dose.dateTime, addDays(now, 1))) title = t('schedule.nextDoseTomorrow')

    return (
        <div
            className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 bg-band px-4 py-4 text-white sm:px-6"
            data-testid="next-dose"
        >
            <div className="min-w-0">
                <p className="text-sm">{title}</p>
                <p className="flex flex-wrap items-baseline gap-x-3">
                    <span className="text-4xl font-bold whitespace-nowrap tabular-nums">{formatTime(dose.dateTime, use24h)}</span>
                    <span className="min-w-0 text-xl font-semibold break-words">{medication.name}</span>
                </p>
                {missed && <p className="mt-1 text-sm">{missed}</p>}
            </div>
            <button
                type="button"
                onClick={() => toggleDoseTaken(medication.id, dose.id)}
                className="min-h-11 rounded-md bg-white px-4 font-semibold text-[#0c4a6e] hover:bg-[#dcebf5] focus-visible:outline-white no-print"
                data-testid="take-next"
            >
                {t('schedule.markTaken')}
            </button>
        </div>
    )
}
