import { forwardRef, useRef, useState, useLayoutEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { format } from 'date-fns'
import { es, enUS } from 'date-fns/locale'
import { type TimelineEntry } from '../utils/medications'
import { formatTime } from '../utils/dateFormat'

interface Prescription {
    id: string
    name: string
    details: string
}

interface PrintTemplateProps {
    patientName: string
    prescriptions: Prescription[]
    timeline: TimelineEntry[]
    layout: '1-col' | '2-col'
    use24h: boolean
    rowsPerPage?: number
}

// Gap between rows = gap-1 = 4px
const ROW_GAP = 4

interface PageRows {
    first: number
    rest: number
}

/** Identify a medication in the rows, where a long name does not fit: A, B... Z, A1, B1... */
function getMedicationTag(index: number): string {
    const letter = String.fromCharCode(65 + (index % 26))
    return index < 26 ? letter : `${letter}${Math.floor(index / 26)}`
}

function paginate<T>(items: T[], firstSize: number, restSize: number): T[][] {
    const pages = [items.slice(0, firstSize)]
    for (let start = firstSize; start < items.length; start += restSize) {
        pages.push(items.slice(start, start + restSize))
    }
    return pages
}

// Inline SVG — avoids html2canvas failing to load relative-URL <img> from off-screen elements
const AppIcon = () => (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="40" height="40"
        style={{ borderRadius: 12, flexShrink: 0, display: 'block' }}>
        <defs>
            <linearGradient id="pt-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#38bdf8" />
                <stop offset="100%" stopColor="#0284c7" />
            </linearGradient>
            <clipPath id="pt-pill">
                <rect x="-70" y="-120" width="140" height="240" rx="70" ry="70" />
            </clipPath>
        </defs>
        <circle cx="256" cy="256" r="240" fill="url(#pt-grad)" />
        <g transform="translate(256,256) rotate(-45)">
            <rect x="-70" y="-120" width="140" height="240" rx="70" ry="70" fill="#ffffff" />
            <rect x="-70" y="0" width="140" height="120" fill="#38bdf8" clipPath="url(#pt-pill)" />
            <path d="M -40 -90 Q -20 -110 40 -90" stroke="white" strokeWidth="8"
                strokeLinecap="round" opacity="0.4" fill="none" />
        </g>
        <line x1="256" y1="256" x2="256" y2="160" stroke="#0c4a6e" strokeWidth="24" strokeLinecap="round" />
        <line x1="256" y1="256" x2="310" y2="256" stroke="#0c4a6e" strokeWidth="24" strokeLinecap="round" />
        <circle cx="256" cy="256" r="18" fill="#0c4a6e" />
    </svg>
)

export const PrintTemplate = forwardRef<HTMLDivElement, PrintTemplateProps>(
    ({ patientName, prescriptions, timeline, layout, use24h, rowsPerPage }, ref) => {
        const { t, i18n } = useTranslation()
        const isEs = i18n.language.startsWith('es')
        const dateLocale = isEs ? es : enUS

        const [computedRows, setComputedRows] = useState<PageRows | null>(
            rowsPerPage === undefined ? null : { first: rowsPerPage, rest: rowsPerPage }
        )

        const probeFirstMainRef = useRef<HTMLDivElement>(null)
        const probeRestMainRef = useRef<HTMLDivElement>(null)
        const probeColHeaderRef = useRef<HTMLDivElement>(null)
        const probeRowRef = useRef<HTMLDivElement>(null)
        const showsMedication = prescriptions.length > 1

        useLayoutEffect(() => {
            if (rowsPerPage !== undefined) return
            const firstMain = probeFirstMainRef.current
            const restMain = probeRestMainRef.current
            const colHeader = probeColHeaderRef.current
            const row = probeRowRef.current
            if (!firstMain || !restMain || !colHeader || !row) return

            // clientHeight of the flex-1 main = exact available space (flex already resolved
            // header height + margins + footer height + margins within the page).
            // Formula: colHeader + N*(row + ROW_GAP) <= main. One row is left free because web
            // fonts can load after measuring and wrap a long name in the header.
            const countRows = (main: HTMLDivElement) =>
                Math.floor((main.clientHeight - colHeader.offsetHeight) / (row.offsetHeight + ROW_GAP)) - 1
            setComputedRows({
                // A long list of medications can fill the first page
                first: Math.max(showsMedication ? 0 : 1, countRows(firstMain)),
                rest: Math.max(1, countRows(restMain)),
            })
        }, [rowsPerPage, showsMedication])

        const formatDate = (date: Date) => format(date, 'MMM d', { locale: dateLocale })

        // Shared column header — mirrors exact column widths used in rows
        const renderColHeader = (innerRef?: React.Ref<HTMLDivElement>) => (
            <div ref={innerRef} className="flex gap-2 px-2 py-1.5 rounded-lg border border-[#e0f2fe] bg-[rgba(224,242,254,0.5)]">
                <div className="w-8 shrink-0 flex justify-center">
                    <span className="text-[10px] font-bold uppercase text-[#0369a1]">{t('print.done')}</span>
                </div>
                <div className="flex-1 text-[10px] font-bold uppercase text-[#0369a1]">{t('print.date')}</div>
                <div className="flex-1 text-[10px] font-bold uppercase text-[#0369a1]">{t('print.time')}</div>
                <div className="w-10 shrink-0 text-[10px] font-bold uppercase text-[#0369a1] text-right">{t('print.columnNumber')}</div>
            </div>
        )

        // Every row must have the same height, so the medication stays on a single line
        const renderRow = (tag: string, name: string, dateTime: Date, number: number, innerRef?: React.Ref<HTMLDivElement>) => (
            <div ref={innerRef} className="flex gap-2 px-2 py-[8px] rounded-lg border border-[#e2e8f0] bg-white">
                {/* Checkbox — items-center centers the 20px circle in the stretched cell */}
                <div className="w-8 shrink-0 flex justify-center items-center">
                    <div className="w-5 h-5 rounded-full border-2 border-[#bae6fd]" />
                </div>
                <div className="flex-1 min-w-0">
                    <div className="flex gap-2 text-sm">
                        <div className="flex-1 font-semibold text-[#334155]">{formatDate(dateTime)}</div>
                        <div className="flex-1 font-bold text-[#38bdf8]">{formatTime(dateTime, use24h)}</div>
                    </div>
                    {showsMedication && (
                        <div className="text-[11px] leading-4 h-5 -mb-1 font-medium text-[#64748b] whitespace-nowrap overflow-hidden">
                            <span className="font-bold text-[#0369a1]">{tag}</span> {name}
                        </div>
                    )}
                </div>
                <div className="w-10 shrink-0 text-sm font-bold text-[#cbd5e1] text-right tabular-nums">
                    {number.toString().padStart(2, '0')}
                </div>
            </div>
        )

        const renderHeader = () => (
            <div className="flex justify-between items-start border-b-2 border-[#e2e8f0] pb-4 mb-4 shrink-0 relative z-10">
                {/* Left: logo + patient */}
                <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-3 mb-2">
                        <AppIcon />
                        <div>
                            <h1 className="font-friendly text-3xl text-[#38bdf8] tracking-tight leading-tight">
                                {t('print.title')}
                            </h1>
                            <p className="text-[10px] font-bold text-[#94a3b8] uppercase tracking-widest">
                                {t('print.subtitle')}
                            </p>
                        </div>
                    </div>
                    <div className="mt-1">
                        <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-0.5">
                            {t('print.patient')}
                        </p>
                        <h2 className="text-3xl font-bold text-[#1e293b] leading-tight">
                            {patientName || '______________'}
                        </h2>
                    </div>
                </div>
                {/* Right: badge + prescription */}
                <div className="flex flex-col items-end min-w-0 max-w-[95mm]">
                    <div className="bg-[#f0f9ff] px-4 py-1.5 rounded-full mb-4 flex items-center gap-2">
                        <span className="material-icons-round text-[#38bdf8] text-sm">favorite</span>
                        <span className="font-friendly text-[#38bdf8] text-base font-medium">
                            {t('print.stayHealthy')}
                        </span>
                    </div>
                    {!showsMedication && prescriptions.map(({ id, name, details }) => (
                        <div key={id} className="text-right max-w-full">
                            <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-0.5">
                                {t('print.prescription')}
                            </p>
                            <h2 className="text-2xl font-bold text-[#25aff4] leading-tight break-words">{name}</h2>
                            <div className="flex items-center justify-end gap-1.5 mt-1 text-[#64748b] text-xs font-medium">
                                <span className="material-icons-round text-xs">schedule</span>
                                <span>{details}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )

        // Only on the first page, so a long list does not take the space of the doses in every page
        const renderPrescriptions = () => showsMedication && (
            <div className="shrink-0 relative z-10 mb-4" data-testid="print-prescriptions">
                <p className="text-xs font-medium text-[#94a3b8] uppercase tracking-wide mb-1">
                    {t('print.prescription')}
                </p>
                <div className="grid grid-cols-2 gap-x-6 gap-y-1">
                    {prescriptions.map(({ id, name, details }, index) => (
                        <div key={id} className="flex gap-2 text-sm leading-5">
                            <span className="shrink-0 font-bold text-[#0369a1]">{getMedicationTag(index)}</span>
                            <div className="min-w-0">
                                <span className="font-bold text-[#25aff4] break-words">{name}</span>
                                <span className="text-xs font-medium text-[#64748b]"> · {details}</span>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )

        const renderFooter = (pageIndex: number, totalPages: number) => (
            <div className="flex items-center justify-between border-t border-[#e2e8f0] pt-3 mt-3 shrink-0 relative z-10">
                <div className="flex items-center gap-1 text-[11px] text-[#94a3b8] font-medium">
                    <span className="material-icons-round text-xs">print</span>
                    {t('print.printedOn')}
                    <span className="text-[#475569] font-bold ml-1">
                        {format(new Date(), 'PP', { locale: dateLocale })}
                    </span>
                </div>
                <p className="font-friendly text-[#cbd5e1] text-xs italic">{t('print.footerQuote')}</p>
                <span className="text-[11px] font-bold text-[#cbd5e1] uppercase tracking-widest">
                    {t('print.page')} {pageIndex + 1} / {totalPages}
                </span>
            </div>
        )

        const PAGE_CLS = "print-sheet bg-white w-[210mm] h-[297mm] p-[10mm] mx-auto relative overflow-hidden text-[#1e293b] flex flex-col"

        // ── Probe render: off-screen, invisible, used only to measure available main height ──
        if (computedRows === null) {
            return (
                <div ref={ref} style={{ position: 'fixed', top: -9999, left: -9999, visibility: 'hidden', pointerEvents: 'none' }}>
                    <div className={PAGE_CLS}>
                        {renderHeader()}
                        {renderPrescriptions()}
                        {/* flex-1 main — its clientHeight is exactly the space left for rows */}
                        <div ref={probeFirstMainRef} className="flex-1 min-h-0" data-testid="probe-first-page">
                            {renderColHeader(probeColHeaderRef)}
                            {renderRow('A', '-', new Date(), 1, probeRowRef)}
                        </div>
                        {renderFooter(0, 1)}
                    </div>
                    <div className={PAGE_CLS}>
                        {renderHeader()}
                        <div ref={probeRestMainRef} className="flex-1 min-h-0" data-testid="probe-other-page" />
                        {renderFooter(0, 1)}
                    </div>
                </div>
            )
        }

        // ── Real paginated render ──
        const columnCount = layout === '2-col' ? 2 : 1
        const pages = paginate(timeline, computedRows.first * columnCount, computedRows.rest * columnCount)
        const totalPages = pages.length

        const renderColumn = (entries: TimelineEntry[]) => (
            <div className="flex flex-col gap-1 w-full">
                {renderColHeader()}
                {entries.map(({ medication, medicationIndex, dose }) => (
                    <div key={`${medication.id}-${dose.id}`}>
                        {renderRow(getMedicationTag(medicationIndex), medication.name, dose.dateTime, dose.number)}
                    </div>
                ))}
            </div>
        )

        return (
            <div ref={ref} className="bg-slate-500/20">
                {pages.map((pageEntries, pageIndex) => {
                    const columns: TimelineEntry[][] = []
                    const pageRows = pageIndex === 0 ? computedRows.first : computedRows.rest
                    if (layout === '2-col') {
                        const left = pageEntries.slice(0, pageRows)
                        const right = pageEntries.slice(pageRows)
                        if (left.length > 0) columns.push(left)
                        if (right.length > 0) columns.push(right)
                    } else if (pageEntries.length > 0) {
                        columns.push(pageEntries)
                    }

                    return (
                        <div key={pageIndex} className={`${PAGE_CLS} mb-4 shadow-lg shrink-0`}>
                            {/* Background decorations */}
                            <div className="absolute top-0 right-0 w-64 h-64 bg-[#f0f9ff] rounded-bl-full -mr-16 -mt-16 z-0 pointer-events-none opacity-60" />
                            <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#f0f9ff] rounded-tr-full -ml-12 -mb-12 z-0 pointer-events-none opacity-60" />

                            {renderHeader()}
                            {pageIndex === 0 && renderPrescriptions()}

                            {/* Main — flex-1 fills the exact space between header and footer */}
                            <main className="flex-1 min-h-0 overflow-hidden relative z-10">
                                <div className={`grid h-full items-start ${columns.length > 1 ? 'grid-cols-2 gap-x-6' : 'grid-cols-1'}`}>
                                    {columns.map((col, idx) => (
                                        <div key={idx}>{renderColumn(col)}</div>
                                    ))}
                                </div>
                            </main>

                            {renderFooter(pageIndex, totalPages)}
                        </div>
                    )
                })}
            </div>
        )
    }
)
