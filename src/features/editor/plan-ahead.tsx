import { RiCalendarScheduleLine } from '@remixicon/react'
import { useEffect, useState } from 'react'
import { Button } from '~/components/ui/button'
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '~/components/ui/drawer'
import { Separator } from '~/components/ui/separator'
import { Spinner } from '~/components/ui/spinner'
import {
  PLAN_RANGES,
  datedTitle,
  plannedDates,
  stickerFileName,
  type PlanRange,
} from '~/domain/advent'
import type { StickerOptions } from '~/domain/sticker-data'
import { canShareFiles, sendStickers, type StickerFile } from '~/share/share-sticker'
import { renderSticker, stickerAssets } from '~/sticker/render-sticker'
import { ChoiceChips } from './choice-chips'
import { adventSourceOf, type PreviewBackground } from './editor-state'
import { FieldRow } from './field-row'
import { showFailure } from './use-sticker-copy'

const MIN_PLANNED_DAYS = 2

const RANGE_LABELS = {
  week: '7 days',
  'rest-of-advent': 'To Dec 24',
} as const satisfies Record<PlanRange, string>

type PlanAheadProps = {
  date: Date
  sticker: StickerOptions
  background: PreviewBackground
  photoUrl: string | null
}

function usePreparedStickers({
  date,
  sticker,
  count,
}: {
  date: Date
  sticker: StickerOptions
  count: number
}) {
  const [prepared, setPrepared] = useState<StickerFile[]>([])

  useEffect(() => {
    const restOfAdvent = plannedDates({ start: date, range: 'rest-of-advent' })
    const nextDay = prepared.length < count ? restOfAdvent[prepared.length] : undefined
    if (!nextDay) return
    const source = adventSourceOf({ date: nextDay, sticker })
    let timer: number | undefined
    let isCancelled = false
    void Promise.all(stickerAssets(source)).then(() => {
      if (isCancelled) return
      timer = window.setTimeout(() => {
        const file = { image: renderSticker(source), name: stickerFileName(nextDay) }
        setPrepared([...prepared, file])
      })
    })
    return () => {
      isCancelled = true
      window.clearTimeout(timer)
    }
  }, [date, sticker, count, prepared])

  return prepared.slice(0, count)
}

function PlanAheadSheet({ date, sticker, background, photoUrl }: PlanAheadProps) {
  const shownPhotoUrl = background === 'photo' ? photoUrl : null
  const [range, setRange] = useState<PlanRange>('week')
  const dates = plannedDates({ start: date, range })
  const count = dates.length
  const files = usePreparedStickers({ date, sticker, count })
  const isReady = files.length === count
  const hasRangeChoice =
    plannedDates({ start: date, range: 'week' }).length <
    plannedDates({ start: date, range: 'rest-of-advent' }).length
  const first = dates[0]
  const last = dates.at(-1)
  const span =
    first && last
      ? `${datedTitle({ date: first, dateStyle: 'short' })} – ${datedTitle({ date: last, dateStyle: 'short' })}`
      : ''
  const verb = canShareFiles(count) ? 'Share' : 'Download'

  return (
    <>
      <DrawerHeader>
        <DrawerTitle>Plan ahead</DrawerTitle>
        <DrawerDescription>
          {span} · {count} stickers in this look
        </DrawerDescription>
      </DrawerHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-4 pt-4">
        {hasRangeChoice ? (
          <div className="mb-3 flex justify-center">
            <ChoiceChips
              values={PLAN_RANGES}
              labels={RANGE_LABELS}
              value={range}
              label="Days to plan"
              onChange={setRange}
            />
          </div>
        ) : null}
        <div
          className="stage relative overflow-hidden rounded-3xl"
          data-background={background}
        >
          {shownPhotoUrl ? (
            <img
              src={shownPhotoUrl}
              alt=""
              draggable={false}
              className="pointer-events-none absolute inset-0 size-full object-cover"
            />
          ) : null}
          <ul className="relative grid grid-cols-4 gap-2 p-3">
            {dates.map((day, index) => {
              const file = files[index]
              return (
                <li
                  key={day.getDate()}
                  className="flex aspect-square items-center justify-center"
                >
                  {file ? (
                    <img
                      src={file.image.url}
                      alt={datedTitle({ date: day, dateStyle: 'short' })}
                      draggable={false}
                      className="max-h-full max-w-full object-contain"
                    />
                  ) : null}
                </li>
              )
            })}
          </ul>
        </div>
      </div>
      <DrawerFooter className="flex-row gap-3 pt-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        <DrawerClose
          render={<Button variant="ghost" size="lg" className="h-12 flex-1 text-base" />}
        >
          Done
        </DrawerClose>
        <Button
          size="lg"
          className="h-12 flex-[1.5] text-base"
          disabled={!isReady}
          onClick={() => {
            sendStickers(files).catch((error: unknown) =>
              showFailure({ title: "Couldn't share the stickers", error }),
            )
          }}
        >
          {isReady ? null : <Spinner data-icon="inline-start" />}
          {isReady
            ? `${verb} ${count} stickers`
            : `Preparing ${files.length + 1} of ${count}…`}
        </Button>
      </DrawerFooter>
    </>
  )
}

export function PlanAhead({ date, sticker, background, photoUrl }: PlanAheadProps) {
  const restOfAdvent = plannedDates({ start: date, range: 'rest-of-advent' })
  if (restOfAdvent.length < MIN_PLANNED_DAYS) return null

  return (
    <Drawer>
      <Separator />
      <FieldRow label="Plan ahead" hasSeparator={false}>
        <DrawerTrigger
          render={
            <Button variant="secondary" className="h-9 px-3 text-base font-medium" />
          }
        >
          <RiCalendarScheduleLine data-icon="inline-start" aria-hidden="true" />
          Next days
        </DrawerTrigger>
      </FieldRow>
      <DrawerContent>
        <PlanAheadSheet
          date={date}
          sticker={sticker}
          background={background}
          photoUrl={photoUrl}
        />
      </DrawerContent>
    </Drawer>
  )
}
