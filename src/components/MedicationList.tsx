import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import { type Medication, countTaken } from '../utils/medications'
import { getMedicationColor } from '../utils/medicationColor'

interface MedicationListProps {
    medications: Medication[]
}

const BUTTON_CLS =
    'p-1 rounded text-slate-400 dark:text-slate-500 transition-colors'

export default function MedicationList({ medications }: MedicationListProps) {
    const { t } = useTranslation()
    const editingId = useScheduleStore((s) => s.editingId)
    const editMedication = useScheduleStore((s) => s.editMedication)
    const removeMedication = useScheduleStore((s) => s.removeMedication)

    const handleRemove = ({ id, name }: Medication) => {
        if (window.confirm(t('schedule.removeMedicationConfirm', { name }))) removeMedication(id)
    }

    return (
        <ul
            aria-label={t('schedule.medications')}
            className="flex flex-wrap gap-3 px-4 sm:px-6 py-4 bg-white/80 dark:bg-surface-dark/60 transition-colors duration-300"
            data-testid="medication-list"
        >
            {medications.map((medication, index) => (
                <li
                    key={medication.id}
                    className={`flex items-center gap-3 max-w-full rounded-lg border px-3 py-2 ${medication.id === editingId
                        ? 'border-primary bg-primary/5'
                        : 'border-slate-200 dark:border-slate-600'
                        }`}
                    data-testid={`medication-${medication.id}`}
                >
                    <span aria-hidden="true" className={`w-2.5 h-2.5 rounded-full shrink-0 ${getMedicationColor(index)}`} />
                    <div className="min-w-0">
                        <p className="text-sm font-semibold break-words">{medication.name}</p>
                        <p className="text-xs text-text-secondary-light dark:text-text-secondary-dark">
                            {t('schedule.everyHours', { count: medication.intervalHours })}
                            {' · '}
                            {t('schedule.progress', { taken: countTaken(medication), total: medication.doses.length })}
                        </p>
                    </div>
                    <div className="flex shrink-0 no-print">
                        <button
                            type="button"
                            onClick={() => editMedication(medication.id)}
                            className={`${BUTTON_CLS} hover:text-primary`}
                            aria-label={t('schedule.editMedication', { name: medication.name })}
                            data-testid={`edit-${medication.id}`}
                        >
                            <span className="material-icons-round text-lg">edit</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleRemove(medication)}
                            className={`${BUTTON_CLS} hover:text-red-500 dark:hover:text-red-400`}
                            aria-label={t('schedule.removeMedication', { name: medication.name })}
                            data-testid={`remove-${medication.id}`}
                        >
                            <span className="material-icons-round text-lg">delete</span>
                        </button>
                    </div>
                </li>
            ))}
        </ul>
    )
}
