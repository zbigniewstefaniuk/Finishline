import { RiShuffleLine } from '@remixicon/react'
import type { Dispatch } from 'react'
import { Button } from '~/components/ui/button'
import { FieldLegend, FieldSet } from '~/components/ui/field'
import { ADVENT_COUNTS, type AdventCount } from '~/domain/advent'
import { shuffledAdventLook, type AdventOptions } from '~/domain/advent-look'
import { ChoiceChips } from './choice-chips'
import { DateField } from './date-field'
import { EditorNoticeBanner } from './editor-notice'
import type { EditorAction, EditorNotice } from './editor-state'
import { FieldRow } from './field-row'

const ADVENT_DATE_INPUT_ID = 'advent-date'

const COUNT_LABELS = {
  day: 'Day',
  countdown: 'Countdown',
} as const satisfies Record<AdventCount, string>

export function AdventFields({
  date,
  options,
  notice,
  dispatch,
}: {
  date: Date
  options: AdventOptions
  notice: EditorNotice | null
  dispatch: Dispatch<EditorAction>
}) {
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
      <FieldRow label="Look" hasSeparator={false}>
        <Button
          variant="secondary"
          className="h-9 px-3 text-base font-medium"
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
    </FieldSet>
  )
}
