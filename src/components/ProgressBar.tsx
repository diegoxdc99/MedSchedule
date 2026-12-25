interface ProgressBarProps {
    taken: number
    total: number
    colorClass: string
}

/** Share of doses taken. Decorative: the same numbers are always written next to it. */
export default function ProgressBar({ taken, total, colorClass }: ProgressBarProps) {
    // Every dose of a medication can be deleted
    const percent = total > 0 ? (taken / total) * 100 : 0

    return (
        <div aria-hidden="true" className="h-2.5 max-w-80 overflow-hidden rounded-full border border-control-line">
            <div className={`h-full ${colorClass}`} style={{ width: `${percent}%` }} />
        </div>
    )
}
