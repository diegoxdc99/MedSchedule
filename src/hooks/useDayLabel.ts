import { addDays, isSameDay } from 'date-fns'
import { useTranslation } from 'react-i18next'
import { formatDay } from '../utils/dateFormat'

/** Name a day relative to now: "Today", "Tomorrow" or the full date. */
export function useDayLabel(now: Date): (date: Date) => string {
    const { t, i18n } = useTranslation()

    return (date) => {
        const day = formatDay(date, i18n.language, now)
        if (isSameDay(date, now)) return t('schedule.today', { day })
        if (isSameDay(date, addDays(now, 1))) return t('schedule.tomorrow', { day })
        return day.charAt(0).toUpperCase() + day.slice(1)
    }
}
