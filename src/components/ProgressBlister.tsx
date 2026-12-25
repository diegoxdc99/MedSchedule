import { type Dose } from '../utils/doseCalculator'

interface ProgressBlisterProps {
    doses: Dose[]
    colorClass: string
}

// More capsules than this would take too much room, so a bar is shown instead
const MAX_CAPSULES = 42

/** Progress drawn like a blister pack: one capsule per dose, filled once it is taken. */
export default function ProgressBlister({ doses, colorClass }: ProgressBlisterProps) {
    if (doses.length > MAX_CAPSULES) {
        const taken = doses.filter((dose) => dose.taken).length
        return (
            <div aria-hidden="true" className="h-2.5 max-w-80 overflow-hidden rounded-full border border-control-line">
                <div className={`h-full ${colorClass}`} style={{ width: `${(taken / doses.length) * 100}%` }} />
            </div>
        )
    }

    return (
        <div aria-hidden="true" className="flex flex-wrap gap-1">
            {doses.map((dose) => (
                <span
                    key={dose.id}
                    className={`h-4 w-2 rounded-full border ${dose.taken ? `${colorClass} border-transparent` : 'border-control-line'}`}
                />
            ))}
        </div>
    )
}
