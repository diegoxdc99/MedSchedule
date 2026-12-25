import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import { getEstimatedEnd } from '../utils/doseCalculator'
import { formatEstimatedEnd } from '../utils/dateFormat'
import { countAllDoses, countTaken, hasMedicationNamed, hasSameSchedule } from '../utils/medications'
import { type ScheduleErrors, type ScheduleField, MAX_INTERVAL_HOURS, validateSchedule } from '../utils/scheduleValidation'
import FieldError from './FieldError'
import SegmentedControl from './SegmentedControl'

const fieldId = (field: ScheduleField) => `config-${field}`
const errorId = (field: ScheduleField) => `${fieldId(field)}-error`

// An emptied number input is kept as NaN, so it is not shown as 0
const toInputValue = (value: number) => (Number.isNaN(value) ? '' : value)

const COMMON_INTERVALS = [4, 6, 8, 12, 24]

const LABEL_CLS = 'mb-1 block text-sm font-semibold'

export default function ConfigPanel() {
    const { t } = useTranslation()
    const {
        medicationName,
        setMedicationName,
        patientName,
        setPatientName,
        startDate,
        setStartDate,
        startTime,
        setStartTime,
        intervalHours,
        setIntervalHours,
        durationType,
        setDurationType,
        durationValue,
        setDurationValue,
        medications,
        editingId,
        showFormErrors,
        setShowFormErrors,
        saveMedication,
        cancelEdit,
        language,
        use24h,
    } = useScheduleStore()

    const form = { medicationName, startDate, startTime, intervalHours, durationType, durationValue }
    const editing = medications.find((medication) => medication.id === editingId)
    const keepsDoses = editing !== undefined && hasSameSchedule(editing, form)
    const otherDoses = countAllDoses(medications.filter((medication) => medication !== editing))
    const problems = validateSchedule(form, keepsDoses ? 0 : otherDoses)
    const invalidFields = Object.keys(problems) as ScheduleField[]
    const errors: ScheduleErrors = showFormErrors ? problems : {}

    // The end date does not depend on the name
    const canEstimateEnd = invalidFields.every((field) => field === 'medicationName')
    const estimatedEnd = canEstimateEnd ? getEstimatedEnd(form) : null

    const fieldProps = (field: ScheduleField) => ({
        id: fieldId(field),
        'aria-invalid': Boolean(errors[field]),
        'aria-describedby': errors[field] ? errorId(field) : undefined,
    })

    const openButtonRef = useRef<HTMLButtonElement>(null)

    const focusName = () => document.getElementById(fieldId('medicationName'))?.focus()

    const unfold = () => {
        flushSync(() => setIsOpen(true))
        focusName()
    }

    // The pressed button can disappear, so move the focus instead of losing it
    const fold = (leave: () => void) => {
        flushSync(() => {
            leave()
            setIsOpen(false)
        })
        // On wide screens this button is hidden and cannot get the focus
        openButtonRef.current?.focus()
        if (document.activeElement === document.body) focusName()
    }

    const handleSubmit = () => {
        if (invalidFields.length > 0) {
            setShowFormErrors(true)
            document.getElementById(fieldId(invalidFields[0]))?.focus()
            return
        }

        const lostCount = editing && !keepsDoses ? countTaken(editing) : 0
        if (lostCount > 0 && !window.confirm(t('config.regenerateConfirm', { count: lostCount }))) return

        const isRepeated = !editing && hasMedicationNamed(medications, medicationName)
        if (isRepeated && !window.confirm(t('config.repeatedConfirm', { name: medicationName.trim() }))) return
        fold(saveMedication)
    }

    const handleCancel = () => {
        fold(() => { if (editing) cancelEdit() })
    }

    let submitLabel = t('config.generateSchedule')
    if (editing) submitLabel = t('config.saveChanges')
    else if (medications.length > 0) submitLabel = t('config.addMedication')

    // On small screens the form is above the schedule, so it is folded once there is one
    const [isOpen, setIsOpen] = useState(false)
    const isFolded = medications.length > 0 && !editing && !isOpen

    useEffect(() => {
        if (editingId) focusName()
    }, [editingId])

    return (
        <section className="self-start rounded-lg border border-line bg-surface no-print lg:sticky lg:top-20 lg:max-h-[calc(100vh-6rem)] lg:overflow-y-auto">
            {isFolded && (
                <button
                    ref={openButtonRef}
                    type="button"
                    onClick={unfold}
                    className="flex min-h-12 w-full items-center justify-center gap-2 font-semibold text-primary lg:hidden"
                    data-testid="open-form"
                >
                    <span aria-hidden="true" className="material-icons-round">add</span>
                    {t('config.newMedication')}
                </button>
            )}

            <div className={`p-4 sm:p-6 lg:block ${isFolded ? 'hidden' : ''}`}>
                <h2 className="mb-5 text-xl font-bold">
                    {editing ? t('config.editMedication') : t('config.newMedication')}
                </h2>

                <div className="space-y-4">
                    <div>
                        <label htmlFor={fieldId('medicationName')} className={LABEL_CLS}>{t('config.medicationName')}</label>
                        <input
                            type="text"
                            value={medicationName}
                            onChange={(e) => setMedicationName(e.target.value)}
                            placeholder={t('config.medicationPlaceholder')}
                            className="field"
                            {...fieldProps('medicationName')}
                            data-testid="medication-name"
                        />
                        <FieldError id={errorId('medicationName')} messageKey={errors.medicationName} />
                    </div>

                    <div>
                        <label htmlFor="config-patientName" className={LABEL_CLS}>
                            {t('config.patientName')}{' '}
                            <span className="font-normal text-muted">{t('config.patientOptional')}</span>
                        </label>
                        <input
                            type="text"
                            value={patientName}
                            onChange={(e) => setPatientName(e.target.value)}
                            placeholder={t('config.patientPlaceholder')}
                            className="field"
                            id="config-patientName"
                            data-testid="patient-name"
                        />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div>
                            <label htmlFor={fieldId('startDate')} className={LABEL_CLS}>{t('config.startDate')}</label>
                            <input
                                type="date"
                                value={startDate}
                                onChange={(e) => setStartDate(e.target.value)}
                                className="field"
                                {...fieldProps('startDate')}
                                data-testid="start-date"
                            />
                            <FieldError id={errorId('startDate')} messageKey={errors.startDate} />
                        </div>
                        <div>
                            <label htmlFor={fieldId('startTime')} className={LABEL_CLS}>{t('config.startTime')}</label>
                            <input
                                type="time"
                                value={startTime}
                                onChange={(e) => setStartTime(e.target.value)}
                                className="field"
                                {...fieldProps('startTime')}
                                data-testid="start-time"
                            />
                            <FieldError id={errorId('startTime')} messageKey={errors.startTime} />
                        </div>
                    </div>

                    <div>
                        <label htmlFor={fieldId('intervalHours')} className={LABEL_CLS}>{t('config.repeatEvery')}</label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                min={0}
                                step="any"
                                max={MAX_INTERVAL_HOURS}
                                value={toInputValue(intervalHours)}
                                onChange={(e) => setIntervalHours(e.target.valueAsNumber)}
                                className="field min-w-0"
                                {...fieldProps('intervalHours')}
                                data-testid="interval-hours"
                            />
                            {COMMON_INTERVALS.map((hours) => (
                                <button
                                    key={hours}
                                    type="button"
                                    onClick={() => setIntervalHours(hours)}
                                    aria-pressed={hours === intervalHours}
                                    aria-label={t('schedule.everyHours', { count: hours })}
                                    className="min-w-9 shrink-0 rounded-md border border-line text-sm font-semibold text-muted hover:text-ink aria-pressed:border-primary aria-pressed:text-primary"
                                    data-testid={`interval-${hours}`}
                                >
                                    {hours}
                                </button>
                            ))}
                        </div>
                        <FieldError id={errorId('intervalHours')} messageKey={errors.intervalHours} />
                    </div>

                    <div>
                        <label htmlFor={fieldId('durationValue')} className={LABEL_CLS}>{t('config.duration')}</label>
                        <div className="flex gap-2">
                            <input
                                type="number"
                                min={1}
                                value={toInputValue(durationValue)}
                                onChange={(e) => setDurationValue(e.target.valueAsNumber)}
                                className="field min-w-0"
                                {...fieldProps('durationValue')}
                                data-testid="duration-value"
                            />
                            <SegmentedControl
                                label={t('config.durationUnit')}
                                options={[
                                    { value: 'days', label: t('config.days') },
                                    { value: 'quantity', label: t('config.doses') },
                                ]}
                                value={durationType}
                                onChange={setDurationType}
                                testId="duration"
                                className="shrink-0"
                            />
                        </div>
                        <FieldError id={errorId('durationValue')} messageKey={errors.durationValue} />
                    </div>
                </div>

                <button
                    type="button"
                    onClick={handleSubmit}
                    className="btn btn-primary mt-6 w-full"
                    data-testid="generate-btn"
                >
                    {submitLabel}
                </button>

                {(editing || isOpen) && (
                    <button
                        type="button"
                        onClick={handleCancel}
                        className={`btn mt-2 w-full ${editing ? '' : 'lg:hidden'}`}
                        data-testid="cancel-edit"
                    >
                        {t('config.cancelEdit')}
                    </button>
                )}

                {estimatedEnd && (
                    <p className="mt-3 text-sm text-muted">
                        {t('config.estimatedEnd', { date: formatEstimatedEnd(estimatedEnd, language, use24h) })}
                    </p>
                )}
            </div>
        </section>
    )
}
