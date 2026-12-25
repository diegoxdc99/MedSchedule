import { useEffect, useState } from 'react'

/** Current time, updated every half minute. */
export function useNow(): Date {
    const [now, setNow] = useState(() => new Date())

    useEffect(() => {
        const timer = setInterval(() => setNow(new Date()), 30_000)
        return () => clearInterval(timer)
    }, [])

    return now
}
