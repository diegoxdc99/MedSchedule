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
    const dialogRef = useRef<HTMLDialogElement>(null)

    // The native modal keeps the focus inside, closes with Escape and gives the focus back
    useEffect(() => {
        const dialog = dialogRef.current
        if (open && !dialog?.open) dialog?.showModal()
        if (!open && dialog?.open) dialog.close()
    }, [open])

    return (
        <dialog
            ref={dialogRef}
            aria-labelledby="print-dialog-title"
            className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-lg bg-surface text-ink backdrop:bg-[#0c1820]/60"
            onClose={onClose}
            // The content covers the dialog, so only the backdrop hits the element itself
            onClick={(e) => { if (e.target === e.currentTarget) onClose() }}
            data-testid="print-dialog"
        >
            <div className="p-6">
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
                        type="button"
                        onClick={() => onExport(columns)}
                        className="btn btn-primary"
                        data-testid="pdf-export"
                    >
                        {t('pdf.export')}
                    </button>
                </div>
            </div>
        </dialog>
    )
}
