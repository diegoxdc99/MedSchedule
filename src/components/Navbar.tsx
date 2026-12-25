import { useTranslation } from 'react-i18next'
import { useScheduleStore } from '../store/useScheduleStore'
import SegmentedControl from './SegmentedControl'

export default function Navbar() {
    const { t, i18n } = useTranslation()
    const { theme, setTheme, use24h, setUse24h, language, setLanguage } = useScheduleStore()

    const handleLanguage = (lang: 'en' | 'es') => {
        setLanguage(lang)
        i18n.changeLanguage(lang)
    }

    return (
        <header className="sticky top-0 z-30 border-b border-line bg-surface no-print">
            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6">
                <h1 className="flex items-center gap-2.5 text-xl font-bold">
                    <img src="/favicon.svg" alt="" className="size-9" />
                    <span className="sr-only sm:not-sr-only">{t('app.title')}</span>
                </h1>

                <div className="flex items-center gap-2">
                    <SegmentedControl
                        label={t('nav.language')}
                        options={[{ value: 'en', label: 'EN' }, { value: 'es', label: 'ES' }]}
                        value={language}
                        onChange={handleLanguage}
                        testId="lang"
                    />
                    <SegmentedControl
                        label={t('nav.timeFormat')}
                        options={[
                            { value: '12h', label: t('nav.timeFormat12') },
                            { value: '24h', label: t('nav.timeFormat24') },
                        ]}
                        value={use24h ? '24h' : '12h'}
                        onChange={(format) => setUse24h(format === '24h')}
                        testId="time"
                    />
                    <button
                        type="button"
                        onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
                        className="icon-btn"
                        data-testid="theme-toggle"
                        aria-label={t(theme === 'dark' ? 'nav.useLight' : 'nav.useDark')}
                    >
                        <span aria-hidden="true" className="material-icons-round">
                            {theme === 'dark' ? 'light_mode' : 'dark_mode'}
                        </span>
                    </button>
                </div>
            </div>
        </header>
    )
}
