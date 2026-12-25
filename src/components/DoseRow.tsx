import { memo } from 'react'
import { useTranslation } from 'react-i18next'
import { type Dose } from '../utils/doseCalculator'
import { formatTime } from '../utils/dateFormat'
import { getDoseCheckboxId } from '../utils/doseCheckboxId'
import { useScheduleStore } from '../store/useScheduleStore'

interface DoseRowProps {
    dose: Dose
    medicationId: string
    medicationName: string
    totalDoses: number
    /** The time has passed and the dose is not marked as taken */
    isMissed: boolean
    /** Color that identifies the medication. Without it, the row does not show the medication. */
    colorClass?: string
}

function DoseRow({ dose, medicationId, medicationName, totalDoses, isMissed, colorClass }: DoseRowProps) {
    const { t } = useTranslation()
    const use24h = useScheduleStore((s) => s.use24h)
    const toggleDoseTaken = useScheduleStore((s) => s.toggleDoseTaken)
    const removeDose = useScheduleStore((s) => s.removeDose)

    return (
        <li
            className="group flex items-center gap-1 pr-2 pl-4 hover:bg-sunken sm:pr-4 sm:pl-6"
            data-testid={`dose-row-${medicationId}-${dose.number}`}
        >
            {/* The whole row marks the dose, so it is easy to hit on a phone */}
            <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3 py-2.5 sm:gap-4">
                <input
                    type="checkbox"
                    id={getDoseCheckboxId(medicationId, dose.id)}
                    checked={dose.taken}
                    onChange={() => toggleDoseTaken(medicationId, dose.id)}
                    className="size-5 shrink-0"
                    data-testid={`dose-checkbox-${medicationId}-${dose.number}`}
                />
                <span className={`w-20 shrink-0 text-lg font-semibold whitespace-nowrap tabular-nums ${dose.taken ? 'text-muted' : ''}`}>
                    {formatTime(dose.dateTime, use24h)}
                </span>
                <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-4">
                    {colorClass && (
                        <span className={`flex min-w-0 items-baseline gap-2 ${dose.taken ? 'text-muted' : ''}`}>
                            <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${colorClass}`} />
                            <span className="min-w-0 break-words">{medicationName}</span>
                        </span>
                    )}
                    <span className="text-sm text-muted">
                        {t('schedule.doseOf', { number: dose.number, total: totalDoses })}
                    </span>
                    {dose.taken && <span className="text-sm font-semibold text-taken">{t('schedule.taken')}</span>}
                    {isMissed && <span className="text-sm font-semibold text-missed">{t('schedule.notMarked')}</span>}
                </span>
            </label>

            <button
                type="button"
                onClick={() => removeDose(medicationId, dose.id)}
                className="icon-btn hover:text-danger sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 pointer-coarse:opacity-100 no-print"
                aria-label={t('schedule.deleteDose', { number: dose.number, name: medicationName })}
                data-testid={`dose-delete-${medicationId}-${dose.number}`}
            >
                <span aria-hidden="true" className="material-icons-round text-xl">delete</span>
            </button>
        </li>
    )
}

// A schedule can have hundreds of rows, and most changes only affect one
export default memo(DoseRow)
