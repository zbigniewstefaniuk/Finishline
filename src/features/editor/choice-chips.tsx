import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'

const ON_OFF = ['on', 'off'] as const

const ON_OFF_LABELS = {
  on: 'On',
  off: 'Off',
} as const satisfies Record<(typeof ON_OFF)[number], string>

export function ChoiceChips<Value extends string>({
  values,
  labels,
  value,
  label,
  onChange,
}: {
  values: readonly Value[]
  labels: Record<Value, string>
  value: Value
  label: string
  onChange: (value: Value) => void
}) {
  return (
    <ToggleGroup
      aria-label={label}
      variant="outline"
      className="flex-wrap"
      value={[value]}
      onValueChange={(next: unknown[]) => {
        const picked = values.find((option) => next.includes(option))
        if (picked) onChange(picked)
      }}
    >
      {values.map((option) => (
        <ToggleGroupItem key={option} value={option} className="h-9 px-3.5">
          {labels[option]}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}

export function OnOffChips({
  isOn,
  label,
  onChange,
}: {
  isOn: boolean
  label: string
  onChange: (isOn: boolean) => void
}) {
  return (
    <ChoiceChips
      values={ON_OFF}
      labels={ON_OFF_LABELS}
      value={isOn ? 'on' : 'off'}
      label={label}
      onChange={(choice) => onChange(choice === 'on')}
    />
  )
}
