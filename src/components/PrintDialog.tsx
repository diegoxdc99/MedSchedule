import { useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import SegmentedControl from './SegmentedControl'

interface PrintDialogProps {
    open: boolean
    onClose: () => void
    onExport: (columns: 1 | 2) => void
}

export default function PrintDialog({ open, onClose, onExport }: PrintDialogProps) {
    const { t } = useTranslation()
    const [columns, setColumns] = useState<1 | 2>(1)
    const exportRef = useRef<HTMLButtonElement>(null)

    useEffect(() => {
        if (open) exportRef.current?.focus()
    }, [open])

    useEffect(() => {
        if (!open) return
        const closeOnEscape = (event: KeyboardEvent) => {
            if (event.key === 'Escape') onClose()
        }
        document.addEventListener('keydown', closeOnEscape)
        return () => document.removeEventListener('keydown', closeOnEscape)
    }, [open, onClose])

    if (!open) return null

    return (
        <div
            className="fixed inset-0 z-50 flex items-center justify-center bg-[#0c1820]/60 p-4"
            onClick={onClose}
            data-testid="print-dialog-overlay"
        >
            <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="print-dialog-title"
                className="w-full max-w-sm rounded-lg bg-surface p-6"
                onClick={(e) => e.stopPropagation()}
                data-testid="print-dialog"
            >
                <h3 id="print-dialog-title" className="mb-4 text-xl font-bold">{t('pdf.dialogTitle')}</h3>

                <p className="mb-1 text-sm font-semibold">{t('pdf.layoutLabel')}</p>
                <SegmentedControl
                    label={t('pdf.layoutLabel')}
                    options={[{ value: '1', label: t('pdf.oneColumn') }, { value: '2', label: t('pdf.twoColumns') }]}
                    value={columns === 1 ? '1' : '2'}
                    onChange={(value) => setColumns(value === '1' ? 1 : 2)}
                    testId="pdf-columns"
                />

                <div className="mt-6 flex justify-end gap-2">
                    <button type="button" onClick={onClose} className="btn" data-testid="pdf-cancel">
                        {t('pdf.cancel')}
                    </button>
                    <button
                        ref={exportRef}
                        type="button"
                        onClick={() => onExport(columns)}
                        className="btn btn-primary"
                        data-testid="pdf-export"
                    >
                        {t('pdf.export')}
                    </button>
                </div>
            </div>
        </div>
    )
}
