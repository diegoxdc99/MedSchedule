interface SegmentedOption<T extends string> {
    value: T
    label: string
}

interface SegmentedControlProps<T extends string> {
    label: string
    options: SegmentedOption<T>[]
    value: T
    onChange: (value: T) => void
    /** Each option gets the test id `<testId>-<value>` */
    testId: string
    className?: string
}

export default function SegmentedControl<T extends string>({
    label, options, value, onChange, testId, className = '',
}: SegmentedControlProps<T>) {
    return (
        <div role="group" aria-label={label} className={`flex rounded-md border border-control-line p-0.5 ${className}`}>
            {options.map((option) => (
                <button
                    key={option.value}
                    type="button"
                    aria-pressed={option.value === value}
                    onClick={() => onChange(option.value)}
                    className="min-h-9 flex-1 rounded-sm px-2.5 text-sm font-semibold whitespace-nowrap text-muted hover:text-ink aria-pressed:bg-primary aria-pressed:text-on-primary"
                    data-testid={`${testId}-${option.value}`}
                >
                    {option.label}
                </button>
            ))}
        </div>
    )
}
