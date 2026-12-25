// Different from the colors of the time of day. The name is always shown next to the color.
const COLORS = ['bg-emerald-500', 'bg-rose-500', 'bg-violet-500', 'bg-orange-500', 'bg-cyan-500', 'bg-lime-500']

export function getMedicationColor(index: number): string {
    return COLORS[index % COLORS.length]
}
