import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import { type Medication, countTaken } from '../utils/medications'
import { getMedicationColor } from '../utils/medicationColor'
import ProgressBar from './ProgressBar'

interface MedicationListProps {
    medications: Medication[]
}

export default function MedicationList({ medications }: MedicationListProps) {
    const { t } = useTranslation()
    const editingId = useScheduleStore((s) => s.editingId)
    const editMedication = useScheduleStore((s) => s.editMedication)
    const removeMedication = useScheduleStore((s) => s.removeMedication)
    const addManualDose = useScheduleStore((s) => s.addManualDose)

    const handleRemove = ({ id, name }: Medication) => {
        if (window.confirm(t('schedule.removeMedicationConfirm', { name }))) removeMedication(id)
    }

    return (
        <ul aria-label={t('schedule.medications')} className="divide-y divide-line border-b border-line" data-testid="medication-list">
            {medications.map((medication, index) => {
                const { id, name, doses, intervalHours } = medication
                const taken = countTaken(medication)
                return (
                    <li
                        key={id}
                        className={`flex flex-wrap items-center gap-x-6 gap-y-2 px-4 py-3 sm:px-6 ${id === editingId ? 'bg-sunken' : ''}`}
                        data-testid={`medication-${id}`}
                    >
                        <div className="min-w-0 flex-1 basis-56">
                            <p className="flex items-baseline gap-2 font-semibold">
                                <span aria-hidden="true" className={`size-2.5 shrink-0 rounded-full ${getMedicationColor(index)}`} />
                                <span className="min-w-0 break-words">{name}</span>
                            </p>
                            <p className="mt-0.5 mb-2 text-sm text-muted">
                                {t('schedule.progress', {
                                    count: intervalHours, taken, total: doses.length,
                                })}
                            </p>
                            <ProgressBar taken={taken} total={doses.length} colorClass={getMedicationColor(index)} />
                        </div>
                        <div className="-ml-2 flex items-center no-print">
                            <button
                                type="button"
                                onClick={() => addManualDose(id)}
                                className="min-h-10 rounded-md px-2 text-sm font-semibold text-primary hover:bg-sunken"
                                aria-label={t('schedule.addDoseOf', { name })}
                                data-testid={`add-dose-${id}`}
                            >
                                {t('schedule.addDose')}
                            </button>
                            <button
                                type="button"
                                onClick={() => editMedication(id)}
                                className="icon-btn"
                                aria-label={t('schedule.editMedication', { name })}
                                data-testid={`edit-${id}`}
                            >
                                <span aria-hidden="true" className="material-icons-round text-xl">edit</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => handleRemove(medication)}
                                className="icon-btn hover:text-danger"
                                aria-label={t('schedule.removeMedication', { name })}
                                data-testid={`remove-${id}`}
                            >
                                <span aria-hidden="true" className="material-icons-round text-xl">delete</span>
                            </button>
                        </div>
                    </li>
                )
            })}
        </ul>
    )
}
