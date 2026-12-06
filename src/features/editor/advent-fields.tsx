import { RiLockLine, RiLockUnlockLine, RiShuffleLine } from '@remixicon/react'
import type { Dispatch } from 'react'
import { Button } from '~/components/ui/button'
import {
  Field,
  FieldDescription,
  FieldLegend,
  FieldSet,
  FieldTitle,
} from '~/components/ui/field'
import { Separator } from '~/components/ui/separator'
import { Toggle } from '~/components/ui/toggle'
import {
  ADVENT_COUNTS,
  ADVENT_DATE_STYLES,
  adventTitle,
  datedTitle,
  specialDayOf,
  type AdventCount,
  type AdventDateStyle,
} from '~/domain/advent'
import {
  canShuffle,
  isPaintedLayout,
  lookPartsOf,
  shuffledAdventLook,
  shuffledParts,
  toggledKept,
  type AdventLookPart,
  type AdventOptions,
} from '~/domain/advent-look'
import { formatList } from '~/domain/format'
import type { StickerOptions } from '~/domain/sticker-data'
import { ChoiceChips, OnOffChips } from './choice-chips'
import { DateField } from './date-field'
import { EditorNoticeBanner } from './editor-notice'
import type { EditorAction, EditorNotice, PreviewBackground } from './editor-state'
import { FieldRow } from './field-row'
import { PlanAhead } from './plan-ahead'
import { ADVENT_LAYOUT_LABELS, PALETTE_LABELS, TYPEFACE_LABELS } from './sticker-options'

const ADVENT_DATE_INPUT_ID = 'advent-date'

const COUNT_LABELS = {
  day: 'Day',
  countdown: 'Countdown',
} as const satisfies Record<AdventCount, string>

const PART_LABELS = {
  layout: 'Layout',
  palette: 'Colours',
  typeface: 'Type',
} as const satisfies Record<AdventLookPart, string>

function dateStyleLabels(date: Date) {
  return {
    day: datedTitle({ date, dateStyle: 'day' }),
    short: datedTitle({ date, dateStyle: 'short' }),
    long: datedTitle({ date, dateStyle: 'long' }),
    number: 'Number only',
  } satisfies Record<AdventDateStyle, string>
}

function partValueLabel({
  part,
  options,
}: {
  part: AdventLookPart
  options: AdventOptions
}) {
  switch (part) {
    case 'layout': {
      return ADVENT_LAYOUT_LABELS[options.layout]
    }
    case 'palette': {
      return PALETTE_LABELS[options.palette]
    }
    case 'typeface': {
      return TYPEFACE_LABELS[options.typeface]
    }
  }
}

function shuffleHint(options: AdventOptions) {
  const isNothingKept = lookPartsOf(options.layout).every(
    (part) => !options.kept.includes(part),
  )
  if (isNothingKept) return 'Tap to keep. Shuffle changes the rest.'
  const parts = shuffledParts(options).map((part) => PART_LABELS[part])
  if (parts.length > 0) return `Shuffle changes ${formatList(parts)}.`
  if (isPaintedLayout(options.layout)) return 'Everything is kept. Shuffle repaints it.'
  return 'Everything is kept. Unlock a part to shuffle it.'
}

function KeepChip({
  label,
  isKept,
  onPress,
}: {
  label: string
  isKept: boolean
  onPress: () => void
}) {
  const LockIcon = isKept ? RiLockLine : RiLockUnlockLine
  return (
    <Toggle
      variant="outline"
      className="h-9 px-3"
      pressed={isKept}
      onPressedChange={onPress}
    >
      <LockIcon aria-hidden="true" className={isKept ? '' : 'text-muted-foreground'} />
      {label}
    </Toggle>
  )
}

function FormatField({
  date,
  title,
  options,
  dispatch,
}: {
  date: Date
  title: string
  options: AdventOptions
  dispatch: Dispatch<EditorAction>
}) {
  const isNamedDay = specialDayOf(date) !== null
  return (
    <>
      <Field className="gap-2.5 py-3.5">
        <FieldTitle className="text-base font-normal">Format</FieldTitle>
        <ChoiceChips
          values={ADVENT_DATE_STYLES}
          labels={dateStyleLabels(date)}
          value={options.dateStyle}
          label="Title format"
          onChange={(dateStyle) =>
            dispatch({ type: 'set-advent', options: { dateStyle } })
          }
        />
        {isNamedDay ? (
          <FieldDescription>{`${title} keeps its name.`}</FieldDescription>
        ) : null}
      </Field>
      <Separator />
    </>
  )
}

function LookField({
  options,
  dispatch,
}: {
  options: AdventOptions
  dispatch: Dispatch<EditorAction>
}) {
  return (
    <>
      <FieldRow label="Look" hasSeparator={false}>
        <Button
          variant="secondary"
          className="h-9 px-3 text-base font-medium"
          disabled={!canShuffle(options)}
          onClick={() =>
            dispatch({
              type: 'set-advent',
              options: shuffledAdventLook({ options, random: Math.random }),
            })
          }
        >
          <RiShuffleLine data-icon="inline-start" aria-hidden="true" />
          Shuffle
        </Button>
      </FieldRow>
      <div
        role="group"
        aria-label="Keep when shuffling"
        className="flex flex-wrap items-center gap-2"
      >
        <span className="mr-1 text-sm text-muted-foreground">Keep</span>
        {lookPartsOf(options.layout).map((part) => (
          <KeepChip
            key={part}
            label={partValueLabel({ part, options })}
            isKept={options.kept.includes(part)}
            onPress={() =>
              dispatch({
                type: 'set-advent',
                options: { kept: toggledKept({ kept: options.kept, part }) },
              })
            }
          />
        ))}
      </div>
      <FieldDescription className="mt-2.5 mb-1">{shuffleHint(options)}</FieldDescription>
    </>
  )
}

export function AdventFields({
  date,
  sticker,
  background,
  photoUrl,
  notice,
  dispatch,
}: {
  date: Date
  sticker: StickerOptions
  background: PreviewBackground
  photoUrl: string | null
  notice: EditorNotice | null
  dispatch: Dispatch<EditorAction>
}) {
  const options = sticker.advent
  const title = adventTitle({ ...options, date })
  const hasFormat = options.showsTitle && options.count === 'day'
  return (
    <FieldSet className="gap-0">
      <FieldLegend variant="label" className="mt-1 mb-0.5 text-muted-foreground">
        Advent
      </FieldLegend>
      <EditorNoticeBanner notice={notice} dispatch={dispatch} />
      <FieldRow label="Date" htmlFor={ADVENT_DATE_INPUT_ID} hasSeparator>
        <DateField
          id={ADVENT_DATE_INPUT_ID}
          value={date}
          onChange={(picked) => dispatch({ type: 'set-date', date: picked })}
        />
      </FieldRow>
      <FieldRow label="Number" hasSeparator>
        <ChoiceChips
          values={ADVENT_COUNTS}
          labels={COUNT_LABELS}
          value={options.count}
          label="Door number"
          onChange={(count) => dispatch({ type: 'set-advent', options: { count } })}
        />
      </FieldRow>
      <FieldRow label="Title" hasSeparator>
        {title ? (
          <span className="mr-1.5 text-sm text-muted-foreground">{title}</span>
        ) : null}
        <OnOffChips
          isOn={options.showsTitle}
          label="Title"
          onChange={(showsTitle) =>
            dispatch({ type: 'set-advent', options: { showsTitle } })
          }
        />
      </FieldRow>
      {hasFormat ? (
        <FormatField date={date} title={title} options={options} dispatch={dispatch} />
      ) : null}
      <LookField options={options} dispatch={dispatch} />
      <PlanAhead
        date={date}
        sticker={sticker}
        background={background}
        photoUrl={photoUrl}
      />
    </FieldSet>
  )
}
