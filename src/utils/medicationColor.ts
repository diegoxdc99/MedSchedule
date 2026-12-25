// The name is always shown next to the color
const COLORS = ['bg-[#d9480f]', 'bg-[#7048e8]', 'bg-[#0c9b72]', 'bg-[#d6336c]', 'bg-[#e08700]', 'bg-[#1c7ed6]']

export function getMedicationColor(index: number): string {
    return COLORS[index % COLORS.length]
}
