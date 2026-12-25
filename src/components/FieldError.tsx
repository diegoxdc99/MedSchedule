import { useTranslation } from 'react-i18next'
import { MAX_DOSES, MAX_INTERVAL_HOURS } from '../utils/scheduleValidation'

interface FieldErrorProps {
    id: string
    messageKey?: string
}

export default function FieldError({ id, messageKey }: FieldErrorProps) {
    const { t } = useTranslation()
    if (!messageKey) return null

    return (
        <p id={id} role="alert" className="mt-1.5 text-sm font-medium text-danger">
            {t(messageKey, { maxDoses: MAX_DOSES, maxHours: MAX_INTERVAL_HOURS })}
        </p>
    )
}
