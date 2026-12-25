import { useState, useRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import DoseRow from './DoseRow'
import MedicationList from './MedicationList'
import NextDose from './NextDose'
import PrintDialog from './PrintDialog'
import { PrintTemplate } from './PrintTemplate'
import { downloadIcsFile } from '../utils/calendarExport'
import { getMedicationColor } from '../utils/medicationColor'
import { getTimeline, groupByDay, isMissed } from '../utils/medications'
import { useDayLabel } from '../hooks/useDayLabel'
import { useNow } from '../hooks/useNow'
import { usePdfExport } from '../hooks/usePdfExport'

export const ScheduleTable = () => {
    const { t, i18n } = useTranslation()
    const medications = useScheduleStore((s) => s.medications)
    const patientName = useScheduleStore((s) => s.patientName)
    const isFormEmpty = useScheduleStore((s) => !s.medicationName && !s.patientName)
    const use24h = useScheduleStore((s) => s.use24h)
    const removeLastDose = useScheduleStore((s) => s.removeLastDose)
    const clearSchedule = useScheduleStore((s) => s.clearSchedule)

    const timeline = useMemo(() => getTimeline(medications), [medications])
    const days = useMemo(() => groupByDay(timeline), [timeline])
    const now = useNow()
    const getDayLabel = useDayLabel(now)
    const hasSeveralMedications = medications.length > 1

    const [showPrintDialog, setShowPrintDialog] = useState(false)
    const [printLayout, setPrintLayout] = useState<'1-col' | '2-col'>('1-col')
    const printRef = useRef<HTMLDivElement>(null)

    // Use custom hook for PDF generation
    const { exportPdf, isGenerating: isGeneratingPdf, error: pdfError } = usePdfExport()

    const handlePdfExport = async (columns: 1 | 2) => {
        setPrintLayout(columns === 1 ? '1-col' : '2-col')
        setShowPrintDialog(false)

        // Allow render cycle to update layout before capturing
        setTimeout(async () => {
            if (printRef.current) {
                await exportPdf(
                    printRef.current,
                    hasSeveralMedications ? 'schedule' : medications[0].name.replace(/\s+/g, '_')
                )
            }
        }, 100)
    }

    const handleClear = () => {
        if (window.confirm(t('schedule.clearConfirm'))) clearSchedule()
    }

    const prescriptions = useMemo(
        () => medications.map(({ id, name, intervalHours }) => ({
            id,
            name,
            details: t('schedule.everyHours', { count: intervalHours }),
        })),
        [medications, t]
    )

    return (
        <section className="relative min-w-0 self-start rounded-lg border border-line bg-surface">
            {/* Hidden Print Template */}
            <div aria-hidden="true" className="fixed left-[-9999px] top-0">
                <PrintTemplate
                    // Measure the pages again when the header can change its height
                    key={JSON.stringify([i18n.language, patientName, prescriptions])}
                    ref={printRef}
                    patientName={patientName}
                    prescriptions={prescriptions}
                    timeline={timeline}
                    layout={printLayout}
                    use24h={use24h}
                />
            </div>

            <div
                className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6"
                data-testid="schedule-header"
            >
                <h2 className="min-w-0 text-xl font-bold break-words">
                    {patientName ? t('schedule.headingFor', { name: patientName }) : t('schedule.heading')}
                </h2>

                <div className="flex flex-wrap items-center gap-2 no-print">
                    <button
                        type="button"
                        onClick={() => downloadIcsFile(medications, patientName, t)}
                        className="btn"
                        disabled={timeline.length === 0 || isGeneratingPdf}
                        data-testid="calendar-export-btn"
                    >
                        <span aria-hidden="true" className="material-icons-round text-xl">event</span>
                        {t('schedule.downloadIcs')}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowPrintDialog(true)}
                        disabled={timeline.length === 0 || isGeneratingPdf}
                        className="btn"
                        data-testid="print-pdf-btn"
                    >
                        <span aria-hidden="true" className="material-icons-round text-xl">print</span>
                        {isGeneratingPdf ? t('schedule.generatingPdf') : t('schedule.printPdf')}
                    </button>
                    <button
                        type="button"
                        onClick={handleClear}
                        disabled={(medications.length === 0 && isFormEmpty) || isGeneratingPdf}
                        className="btn border-transparent text-muted"
                        data-testid="clear-schedule"
                    >
                        {t('schedule.clear')}
                    </button>
                </div>

                {pdfError && (
                    <p role="alert" className="w-full text-sm font-medium text-danger">
                        {t('schedule.pdfError', { reason: pdfError })}
                    </p>
                )}
            </div>

            {timeline.length > 0 && <NextDose timeline={timeline} now={now} />}
            {medications.length > 0 && <MedicationList medications={medications} />}

            <div data-testid="dose-list">
                {medications.length === 0 && (
                    <p className="border-t border-line px-4 py-16 text-center text-muted sm:px-6">{t('schedule.empty')}</p>
                )}

                {days.map(({ key, date, entries }) => (
                    <section key={key} aria-labelledby={`day-${key}`}>
                        <div className="sticky top-16 z-10 flex items-baseline justify-between gap-4 border-b border-line bg-sunken px-4 py-2 sm:px-6">
                            <h3 id={`day-${key}`} className="font-semibold">{getDayLabel(date)}</h3>
                            <p className="shrink-0 text-sm text-muted">
                                {t('schedule.dayProgress', {
                                    taken: entries.filter(({ dose }) => dose.taken).length, total: entries.length,
                                })}
                            </p>
                        </div>
                        <ul className="py-1">
                            {entries.map(({ medication, medicationIndex, dose }) => (
                                <DoseRow
                                    key={`${medication.id}-${dose.id}`}
                                    dose={dose}
                                    medicationId={medication.id}
                                    medicationName={medication.name}
                                    totalDoses={medication.doses.length}
                                    isMissed={isMissed(dose, now)}
                                    colorClass={hasSeveralMedications ? getMedicationColor(medicationIndex) : undefined}
                                />
                            ))}
                        </ul>
                    </section>
                ))}

                {/* With several medications it would not be clear which one loses the dose */}
                {medications.length === 1 && (
                    <div className="border-t border-line px-4 py-3 sm:px-6 no-print">
                        <button
                            type="button"
                            onClick={removeLastDose}
                            disabled={timeline.length === 0 || isGeneratingPdf}
                            className="btn border-transparent text-muted -ml-4"
                            data-testid="remove-last"
                        >
                            {t('schedule.removeLast')}
                        </button>
                    </div>
                )}
            </div>

            {/* Print Dialog */}
            <PrintDialog
                open={showPrintDialog}
                onClose={() => setShowPrintDialog(false)}
                onExport={handlePdfExport}
            />
        </section>
    )
}
