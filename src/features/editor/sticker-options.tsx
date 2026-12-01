import { RiCheckLine } from '@remixicon/react'
import type { Dispatch } from 'react'
import {
  Field,
  FieldDescription,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '~/components/ui/field'
import { Input } from '~/components/ui/input'
import { Toggle } from '~/components/ui/toggle'
import { ToggleGroup, ToggleGroupItem } from '~/components/ui/toggle-group'
import { ACTIVITIES, type ActivityType } from '~/domain/activity'
import {
  LINE_LAYOUTS,
  PAINTED_LAYOUTS,
  isPaintedLayout,
  ADVENT_PALETTES,
  ADVENT_TYPEFACES,
  type AdventLayout,
  type AdventOptions,
  type AdventPalette,
  type AdventTypeface,
} from '~/domain/advent-look'
import { formatList } from '~/domain/format'
import {
  STICKER_INKS,
  STICKER_SEASONS,
  STICKER_STYLES,
  STICKER_TITLE_MAX_LENGTH,
  describeStat,
  statLabel,
  type StickerInk,
  type StickerOptions,
  type StickerSeason,
  type StickerStyle,
} from '~/domain/sticker-data'
import { MAX_SECONDARY_STATS, statsFor, type Workout } from '~/domain/workout'
import { paletteColors } from '~/sticker/advent-drawing'
import { ChoiceChips } from './choice-chips'
import type { EditorAction } from './editor-state'
import { FieldRow, blurOnEnter } from './field-row'

const STICKER_TITLE_INPUT_ID = 'sticker-title'

const INK_LABELS = {
  light: 'Light',
  dark: 'Dark',
} as const satisfies Record<StickerInk, string>

export const SEASON_LABELS = {
  off: 'Off',
  advent: 'Advent',
} as const satisfies Record<StickerSeason, string>

export const STYLE_LABELS = {
  minimal: 'Minimal',
  strip: 'Strip',
  editorial: 'Editorial',
  grid: 'Grid',
  stack: 'Stack',
  caption: 'Caption',
  bib: 'Race bib',
} as const satisfies Record<StickerStyle, string>

export const ADVENT_LAYOUT_LABELS = {
  door: 'Door',
  bauble: 'Bauble',
  tag: 'Gift tag',
  wreath: 'Wreath',
  stamp: 'Stamp',
  bow: 'Bow',
  motif: 'Motif',
  holly: 'Holly',
  label: 'Label',
} as const satisfies Record<AdventLayout, string>

export const PALETTE_LABELS = {
  snow: 'Snow',
  fir: 'Fir',
  burgundy: 'Burgundy',
  frost: 'Frost',
  berry: 'Berry',
} as const satisfies Record<AdventPalette, string>

const TYPEFACE_LABELS = {
  sans: 'Sans',
  serif: 'Serif',
} as const satisfies Record<AdventTypeface, string>

const CUT_OUT_CHOICES = ['on', 'off'] as const

const CUT_OUT_LABELS = {
  on: 'On',
  off: 'Off',
} as const satisfies Record<(typeof CUT_OUT_CHOICES)[number], string>

function chipHint({ isFull, missing }: { isFull: boolean; missing: string[] }) {
  if (isFull) return 'Three stats is the most that fits on the sticker.'
  if (missing.length === 0) return ''
  const verb = missing.length > 1 ? 'need values' : 'needs a value'
  return `${formatList(missing)} ${verb} above.`
}

function Chip({
  label,
  isPicked,
  isDisabled,
  onPress,
}: {
  label: string
  isPicked: boolean
  isDisabled: boolean
  onPress: () => void
}) {
  return (
    <Toggle
      variant="outline"
      className="h-11 px-4 text-[15px]"
      pressed={isPicked}
      disabled={isDisabled}
      onPressedChange={onPress}
    >
      {isPicked ? <RiCheckLine aria-hidden="true" /> : null}
      {label}
    </Toggle>
  )
}

function InkField({
  ink,
  hasSeparator,
  dispatch,
}: {
  ink: StickerInk
  hasSeparator: boolean
  dispatch: Dispatch<EditorAction>
}) {
  return (
    <FieldRow label="Ink" hasSeparator={hasSeparator}>
      <ChoiceChips
        values={STICKER_INKS}
        labels={INK_LABELS}
        value={ink}
        label="Sticker ink"
        onChange={(picked) => dispatch({ type: 'set-ink', ink: picked })}
      />
    </FieldRow>
  )
}

function PaletteChips({
  palette,
  ink,
  onChange,
}: {
  palette: AdventPalette
  ink: StickerInk
  onChange: (palette: AdventPalette) => void
}) {
  return (
    <ToggleGroup
      aria-label="Sticker colours"
      variant="outline"
      className="flex-wrap"
      value={[palette]}
      onValueChange={(next: unknown[]) => {
        const picked = ADVENT_PALETTES.find((option) => next.includes(option))
        if (picked) onChange(picked)
      }}
    >
      {ADVENT_PALETTES.map((option) => {
        const colors = paletteColors({ palette: option, ink })
        return (
          <ToggleGroupItem key={option} value={option} className="h-9 gap-2 px-3.5">
            <span
              aria-hidden="true"
              className="flex size-4 items-center justify-center rounded-full ring-1 ring-border"
              style={{ backgroundColor: colors.paper ?? 'transparent' }}
            >
              <span
                className="size-2 rounded-full"
                style={{ backgroundColor: colors.ink }}
              />
            </span>
            {PALETTE_LABELS[option]}
          </ToggleGroupItem>
        )
      })}
    </ToggleGroup>
  )
}

export function AdventOptionsSection({
  advent,
  ink,
  dispatch,
}: {
  advent: AdventOptions
  ink: StickerInk
  dispatch: Dispatch<EditorAction>
}) {
  const set = (options: Partial<AdventOptions>) =>
    dispatch({ type: 'set-advent', options })
  const isPainted = isPaintedLayout(advent.layout)
  const usesInk = !isPainted && advent.palette === 'snow'
  return (
    <FieldSet className="mt-5 gap-0">
      <Field className="gap-2.5 border-b border-border pb-3.5">
        <FieldTitle className="text-base font-normal">Layout</FieldTitle>
        <span className="text-sm text-muted-foreground">Line</span>
        <ChoiceChips
          values={LINE_LAYOUTS}
          labels={ADVENT_LAYOUT_LABELS}
          value={advent.layout}
          label="Line layout"
          onChange={(layout) => set({ layout })}
        />
        <span className="text-sm text-muted-foreground">Watercolour</span>
        <ChoiceChips
          values={PAINTED_LAYOUTS}
          labels={ADVENT_LAYOUT_LABELS}
          value={advent.layout}
          label="Watercolour layout"
          onChange={(layout) => set({ layout })}
        />
      </Field>
      {isPainted ? null : (
        <Field className="gap-2.5 border-b border-border py-3.5">
          <FieldTitle className="text-base font-normal">Colours</FieldTitle>
          <PaletteChips
            palette={advent.palette}
            ink={ink}
            onChange={(palette) => set({ palette })}
          />
        </Field>
      )}
      {usesInk ? (
        <InkField ink={ink} hasSeparator dispatch={dispatch} />
      ) : (
        <FieldRow label="Cut-out edge" hasSeparator>
          <ChoiceChips
            values={CUT_OUT_CHOICES}
            labels={CUT_OUT_LABELS}
            value={advent.hasOutline ? 'on' : 'off'}
            label="Cut-out edge"
            onChange={(choice) => set({ hasOutline: choice === 'on' })}
          />
        </FieldRow>
      )}
      <FieldRow label="Type" hasSeparator={false}>
        <ChoiceChips
          values={ADVENT_TYPEFACES}
          labels={TYPEFACE_LABELS}
          value={advent.typeface}
          label="Number typeface"
          onChange={(typeface) => set({ typeface })}
        />
      </FieldRow>
    </FieldSet>
  )
}

export function StickerOptionsSection({
  options,
  activity,
  workout,
  dispatch,
}: {
  options: StickerOptions
  activity: ActivityType
  workout: Workout | null
  dispatch: Dispatch<EditorAction>
}) {
  const isFull = options.stats.length >= MAX_SECONDARY_STATS
  const chips = statsFor(activity).map((stat) => {
    const isPicked = options.stats.includes(stat)
    const hasValue = workout !== null && describeStat({ stat, workout }) !== null
    return {
      stat,
      label: statLabel({ stat, activity }),
      isPicked,
      hasValue,
      isDisabled: !isPicked && (!hasValue || isFull),
    }
  })
  const missing = chips
    .filter((chip) => !chip.hasValue && !chip.isPicked)
    .map((chip) => chip.label)

  return (
    <FieldSet className="mt-5 gap-0">
      <FieldLegend
        variant="label"
        className="mb-2.5 flex w-full items-baseline justify-between text-muted-foreground"
      >
        On the sticker
        <span className="font-normal tabular-nums">
          {`${options.stats.length} of ${MAX_SECONDARY_STATS}`}
        </span>
      </FieldLegend>
      <div className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <Chip
            key={chip.stat}
            label={chip.label}
            isPicked={chip.isPicked}
            isDisabled={chip.isDisabled}
            onPress={() => dispatch({ type: 'toggle-stat', stat: chip.stat })}
          />
        ))}
        <Chip
          label="Date"
          isPicked={options.showsDate}
          isDisabled={false}
          onPress={() => dispatch({ type: 'toggle-date' })}
        />
      </div>
      <FieldDescription className="mt-3 min-h-5">
        {chipHint({ isFull, missing })}
      </FieldDescription>
      <Field className="gap-2.5 border-b border-border py-3.5">
        <FieldTitle className="text-base font-normal">Style</FieldTitle>
        <ChoiceChips
          values={STICKER_STYLES}
          labels={STYLE_LABELS}
          value={options.style}
          label="Sticker style"
          onChange={(style) => dispatch({ type: 'set-style', style })}
        />
      </Field>
      <FieldRow label="Title" htmlFor={STICKER_TITLE_INPUT_ID} hasSeparator>
        <Input
          id={STICKER_TITLE_INPUT_ID}
          className="h-9 w-48 text-right text-base font-medium"
          value={options.title}
          placeholder={ACTIVITIES[activity].label}
          maxLength={STICKER_TITLE_MAX_LENGTH}
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          enterKeyHint="done"
          onChange={(event) => dispatch({ type: 'set-title', title: event.target.value })}
          onKeyDown={blurOnEnter}
        />
      </FieldRow>
      <InkField ink={options.ink} hasSeparator dispatch={dispatch} />
      <FieldRow label="Season" hasSeparator={false}>
        <ChoiceChips
          values={STICKER_SEASONS}
          labels={SEASON_LABELS}
          value={options.season}
          label="Season badge"
          onChange={(season) => dispatch({ type: 'set-season', season })}
        />
      </FieldRow>
    </FieldSet>
  )
}
