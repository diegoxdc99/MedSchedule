import { useState, useRef, useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import DoseRow from './DoseRow'
import MedicationList from './MedicationList'
import PrintDialog from './PrintDialog'
import { PrintTemplate } from './PrintTemplate'
import { downloadIcsFile } from '../utils/calendarExport'
import { getMedicationColor } from '../utils/medicationColor'
import { getTimeline } from '../utils/medications'
import { usePdfExport } from '../hooks/usePdfExport'

export const ScheduleTable = () => {
    const { t, i18n } = useTranslation()
    const medications = useScheduleStore((s) => s.medications)
    const patientName = useScheduleStore((s) => s.patientName)
    const isFormEmpty = useScheduleStore((s) => !s.medicationName && !s.patientName)
    const use24h = useScheduleStore((s) => s.use24h)
    const removeLastDose = useScheduleStore((s) => s.removeLastDose)
    const addManualDose = useScheduleStore((s) => s.addManualDose)
    const clearSchedule = useScheduleStore((s) => s.clearSchedule)

    const timeline = useMemo(() => getTimeline(medications), [medications])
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

    const prescriptions = medications.map(({ id, name, intervalHours }) => ({
        id,
        name,
        details: t('schedule.everyHours', { count: intervalHours }),
    }))

    return (
        <section className="lg:col-span-8 flex flex-col h-full print-full-width relative">
            {/* Hidden Print Template */}
            <div className="fixed left-[-9999px] top-0">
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

            {/* Header Bar */}
            <div
                className="relative z-10 bg-white/80 dark:bg-surface-dark/60 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-soft dark:shadow-dark-soft rounded-t-xl border-b-0 p-6 flex flex-col xl:flex-row xl:items-center justify-between gap-4 transition-colors duration-300"
                data-testid="schedule-header"
            >
                <div className="flex items-start gap-4 min-w-0 flex-1">
                    <div className="w-12 h-12 rounded-full bg-gradient-to-br from-primary to-blue-600 flex items-center justify-center text-white shadow-lg shadow-blue-500/30 shrink-0">
                        <span className="material-icons-round text-2xl">calendar_today</span>
                    </div>
                    <div className="min-w-0 flex-1">
                        <h2 className="text-xl font-bold text-text-primary-light dark:text-text-primary-dark">
                            {t('schedule.heading')}
                        </h2>
                        {patientName && (
                            <p className="flex flex-wrap items-center gap-1 text-sm text-text-secondary-light dark:text-text-secondary-dark mt-1">
                                <span className="shrink-0">{t('schedule.forPatient')}</span>
                                <span className="font-medium break-words min-w-0">{patientName}</span>
                            </p>
                        )}
                    </div>
                </div>

                {/* Action Buttons */}
                <div className="flex items-center gap-3 no-print flex-wrap">
                    {/* Remove Last: with several medications it would not be clear which one loses the dose */}
                    {!hasSeveralMedications && (
                        <button
                            onClick={removeLastDose}
                            disabled={timeline.length === 0 || isGeneratingPdf}
                            className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 text-text-primary-light dark:text-text-primary-dark font-semibold py-2 px-4 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors duration-200 flex items-center gap-2 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                            data-testid="remove-last"
                        >
                            <span className="material-icons-round text-lg text-slate-400 dark:text-slate-500">
                                remove_circle_outline
                            </span>
                            <span className="hidden sm:inline">{t('schedule.removeLast')}</span>
                        </button>
                    )}

                    {/* Clear Schedule */}
                    <button
                        type="button"
                        onClick={handleClear}
                        disabled={(medications.length === 0 && isFormEmpty) || isGeneratingPdf}
                        aria-label={t('schedule.clear')}
                        className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-600 text-text-primary-light dark:text-text-primary-dark font-semibold py-2 px-4 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors duration-200 flex items-center gap-2 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                        data-testid="clear-schedule"
                    >
                        <span className="material-icons-round text-lg text-slate-400 dark:text-slate-500">
                            delete_sweep
                        </span>
                        <span className="hidden sm:inline">{t('schedule.clear')}</span>
                    </button>

                    {/* Error Message */}
                    {pdfError && (
                        <div className="text-xs text-red-500 font-medium bg-red-50 dark:bg-red-900/20 px-2 py-1 rounded-lg border border-red-100 dark:border-red-800 animate-pulse mr-2">
                            {pdfError}
                        </div>
                    )}

                    {/* Calendar Download */}
                    <button
                        onClick={() => downloadIcsFile(medications, patientName, t)}
                        className="bg-indigo-50 dark:bg-indigo-500/10 border border-indigo-100 dark:border-indigo-500/20 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-100 dark:hover:bg-indigo-500/20 font-semibold py-2 px-4 rounded-lg transition-colors duration-200 flex items-center gap-2 text-sm disabled:opacity-40 disabled:cursor-not-allowed"
                        disabled={timeline.length === 0 || isGeneratingPdf}
                        data-testid="calendar-export-btn"
                    >
                        <span className="material-icons-round text-lg">event</span>
                        <span>{t('schedule.downloadIcs')}</span>
                    </button>

                    {/* Print / PDF */}
                    <button
                        onClick={() => setShowPrintDialog(true)}
                        disabled={timeline.length === 0 || isGeneratingPdf}
                        className="bg-slate-800 hover:bg-slate-900 text-white dark:bg-slate-700 dark:hover:bg-slate-600 dark:text-slate-200 dark:border dark:border-slate-600 font-bold py-2 px-5 rounded-lg shadow-lg flex items-center gap-2 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                        data-testid="print-pdf-btn"
                    >
                        {isGeneratingPdf ? (
                            <span className="material-icons-round animate-spin">refresh</span>
                        ) : (
                            <span className="material-icons-round">print</span>
                        )}
                        <span>{isGeneratingPdf ? t('schedule.generatingPdf') : t('schedule.printPdf')}</span>
                    </button>
                </div>
            </div>

            {medications.length > 0 && <MedicationList medications={medications} />}

            {/* Table */}
            <div className="bg-white/80 dark:bg-surface-dark/60 backdrop-blur-xl border border-white/20 dark:border-white/10 shadow-soft dark:shadow-dark-soft rounded-b-xl border-t-0 flex-grow flex flex-col overflow-hidden min-h-[500px] transition-colors duration-300">
                {/* Table Header */}
                <div className="grid grid-cols-12 gap-2 sm:gap-4 px-4 sm:px-6 py-4 bg-slate-50/50 dark:bg-slate-800/40 border-b border-slate-100 dark:border-slate-700/50 text-xs font-bold uppercase tracking-wider text-text-secondary-light dark:text-text-secondary-dark">
                    <div className="col-span-1">{t('schedule.columnNumber')}</div>
                    <div className="col-span-4 sm:col-span-3">{t('schedule.columnDate')}</div>
                    <div className="col-span-4 sm:col-span-3">{t('schedule.columnTime')}</div>
                    <div className="col-span-2 sm:col-span-4 text-center sm:text-left">{t('schedule.columnStatus')}</div>
                    <div className="col-span-1 flex justify-end">
                        <span className="sr-only sm:not-sr-only">{t('schedule.columnActions')}</span>
                    </div>
                </div>

                {/* Table Body */}
                <div className="overflow-y-auto flex-grow" data-testid="dose-list">
                    {medications.length === 0 ? (
                        <div className="flex flex-col items-center justify-center h-full text-slate-400 dark:text-slate-600 py-20">
                            <span className="material-icons-round text-6xl mb-4 animate-pulse-soft">medication</span>
                            <p className="text-sm font-medium">{t('config.description')}</p>
                        </div>
                    ) : (
                        <>
                            {timeline.map(({ medication, medicationIndex, dose }, index) => (
                                <DoseRow
                                    key={`${medication.id}-${dose.id}`}
                                    dose={dose}
                                    index={index}
                                    medicationId={medication.id}
                                    medicationName={medication.name}
                                    colorClass={hasSeveralMedications ? getMedicationColor(medicationIndex) : undefined}
                                />
                            ))}

                            {/* Add Dose Buttons */}
                            <div className="px-6 py-4 no-print flex flex-col gap-2">
                                {medications.map(({ id, name }) => (
                                    <button
                                        key={id}
                                        type="button"
                                        onClick={() => addManualDose(id)}
                                        className="w-full py-3 px-4 border-2 border-dashed border-slate-200 dark:border-slate-700/50 rounded-lg text-slate-400 dark:text-slate-500 font-bold text-sm hover:border-primary hover:text-primary dark:hover:text-blue-400 dark:hover:border-blue-400 transition-all duration-300 flex items-center justify-center gap-2"
                                        data-testid={`add-dose-${id}`}
                                    >
                                        <span className="material-icons-round">add</span>
                                        <span className="min-w-0 break-words">
                                            {hasSeveralMedications ? t('schedule.addDoseOf', { name }) : t('schedule.addDose')}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        </>
                    )}
                </div>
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
