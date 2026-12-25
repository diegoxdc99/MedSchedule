import { useEffect, useRef, useState } from 'react'
import { addDays, isSameDay } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import { type TimelineEntry, getNextDose, isDue } from '../utils/medications'
import { formatDay, formatTime } from '../utils/dateFormat'
import { getDoseCheckboxId } from '../utils/doseCheckboxId'

interface NextDoseProps {
    timeline: TimelineEntry[]
    now: Date
}

interface MarkButtonProps {
    name: string
    onMark: () => void
}

const SETTLE_MS = 800

/**
 * Render it with the dose as key. It ignores clicks right after appearing, because the dose in the
 * band changes after marking one and with time: a double click must not mark the next one too.
 */
function MarkButton({ name, onMark }: MarkButtonProps) {
    const { t } = useTranslation()
    const shownAt = useRef(Infinity)

    useEffect(() => {
        shownAt.current = performance.now()
    }, [])

    return (
        <button
            type="button"
            onClick={() => {
                if (performance.now() - shownAt.current >= SETTLE_MS) onMark()
            }}
            aria-label={t('schedule.markTakenOf', { name })}
            className="min-h-11 rounded-md bg-white px-4 font-semibold text-[#0c4a6e] hover:bg-[#dcebf5] focus-visible:outline-white no-print"
            data-testid="take-next"
        >
            {t('schedule.markTaken')}
        </button>
    )
}

const LINK_CLS = 'min-h-8 font-semibold underline underline-offset-2 focus-visible:outline-white no-print'

/** The dose to take now or next, which is what most visits are for. */
export default function NextDose({ timeline, now }: NextDoseProps) {
    const { t, i18n } = useTranslation()
    const use24h = useScheduleStore((s) => s.use24h)
    const toggleDoseTaken = useScheduleStore((s) => s.toggleDoseTaken)
    const [markedId, setMarkedId] = useState<string | null>(null)
    const statusRef = useRef<HTMLParagraphElement>(null)

    const { next, missed } = getNextDose(timeline, now)
    const marked = timeline.find(({ medication, dose }) => dose.taken && getDoseCheckboxId(medication.id, dose.id) === markedId)

    // The button that was pressed is gone, so a repeated Enter must not reach the next one
    useEffect(() => {
        if (markedId) statusRef.current?.focus()
    }, [markedId])

    const showFirstMissed = () => {
        const [{ medication, dose }] = missed
        const checkbox = document.getElementById(getDoseCheckboxId(medication.id, dose.id))
        checkbox?.scrollIntoView({ block: 'center' })
        checkbox?.focus({ preventScroll: true })
    }

    let title = ''
    if (next) {
        const { dateTime } = next.dose
        title = t('schedule.nextDose', { day: formatDay(dateTime, i18n.language, now) })
        if (isSameDay(dateTime, now)) title = t('schedule.nextDoseToday')
        else if (isSameDay(dateTime, addDays(now, 1))) title = t('schedule.nextDoseTomorrow')
    }

    return (
        <div
            className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3 bg-band px-4 py-4 text-white print:bg-white print:text-ink sm:px-6"
            data-testid="next-dose"
        >
            <div className="min-w-0">
                {next && (
                    <>
                        <p className="text-sm">{title}</p>
                        <p className="flex flex-wrap items-baseline gap-x-3">
                            <span className="text-4xl font-bold whitespace-nowrap tabular-nums">
                                {formatTime(next.dose.dateTime, use24h)}
                            </span>
                            <span className="min-w-0 text-xl font-semibold break-words">{next.medication.name}</span>
                        </p>
                    </>
                )}
                {!next && missed.length === 0 && <p className="font-semibold">{t('schedule.allTaken')}</p>}
                {missed.length > 0 && (
                    <button type="button" onClick={showFirstMissed} className={`${LINK_CLS} text-sm`} data-testid="show-missed">
                        {t('schedule.missed', { count: missed.length })}
                    </button>
                )}
                {marked && (
                    <p ref={statusRef} tabIndex={-1} role="status" className="text-sm outline-none">
                        {t('schedule.marked', {
                            name: marked.medication.name, time: formatTime(marked.dose.dateTime, use24h),
                        })}{' '}
                        <button
                            type="button"
                            onClick={() => toggleDoseTaken(marked.medication.id, marked.dose.id)}
                            className={LINK_CLS}
                            data-testid="undo-mark"
                        >
                            {t('schedule.undo')}
                        </button>
                    </p>
                )}
            </div>

            {/* A dose that is hours away is not offered: it is probably another one that was taken */}
            {next && isDue(next.dose, now) && (
                <MarkButton
                    key={getDoseCheckboxId(next.medication.id, next.dose.id)}
                    name={next.medication.name}
                    onMark={() => {
                        toggleDoseTaken(next.medication.id, next.dose.id)
                        setMarkedId(getDoseCheckboxId(next.medication.id, next.dose.id))
                    }}
                />
            )}
        </div>
    )
}
