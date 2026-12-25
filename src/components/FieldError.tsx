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
        <p id={id} role="alert" className="mt-2 text-xs font-medium text-red-600 dark:text-red-400">
            {t(messageKey, { maxDoses: MAX_DOSES, maxHours: MAX_INTERVAL_HOURS })}
        </p>
    )
}
