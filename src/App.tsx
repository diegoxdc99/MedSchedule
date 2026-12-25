import { useEffect } from 'react'
import './i18n'
import './index.css'
import Navbar from './components/Navbar'
import ConfigPanel from './components/ConfigPanel'
import { ScheduleTable } from './components/ScheduleTable'
import { useScheduleStore } from './store/useScheduleStore'

export default function App() {
  const theme = useScheduleStore((s) => s.theme)
  const language = useScheduleStore((s) => s.language)

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    document.documentElement.lang = language
  }, [language])

  return (
    <div className="min-h-screen">
      <Navbar />
      <main className="mx-auto grid max-w-7xl gap-4 p-3 sm:p-6 lg:grid-cols-[21rem_minmax(0,1fr)] lg:gap-6">
        <ConfigPanel />
        <ScheduleTable />
      </main>
    </div>
  )
}
