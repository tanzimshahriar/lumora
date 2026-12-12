'use client'

import { rateTitle } from '@/lib/actions'
import { cn } from '@/lib/cn'
import type { MediaType } from '@/lib/media'
import { Heart, ThumbsDown, ThumbsUp, type LucideIcon } from 'lucide-react'
import { useOptimistic, useState, useTransition } from 'react'

type Rating = -1 | 1 | 2

const OPTIONS: { value: Rating; label: string; icon: LucideIcon }[] = [
  { value: -1, label: 'Not for me', icon: ThumbsDown },
  { value: 1, label: 'I like this', icon: ThumbsUp },
  { value: 2, label: 'Love this!', icon: Heart },
]

/** Three-way rating; pressing the active choice clears it. */
export function RatingButtons({
  type,
  id,
  initialRating,
}: {
  type: MediaType
  id: number
  initialRating: Rating | null
}) {
  const [rating, setRating] = useState(initialRating)
  const [optimistic, setOptimistic] = useOptimistic(rating)
  const [, startTransition] = useTransition()

  const choose = (value: Rating) => {
    const next = optimistic === value ? null : value
    startTransition(async () => {
      setOptimistic(next)
      try {
        const result = await rateTitle({ type, id, rating: next })
        setRating(result.rating)
      } catch {
        // The optimistic value rolls back on its own when the action fails.
      }
    })
  }

  return (
    <div
      role="group"
      aria-label="Rate this title"
      className="inline-flex h-12 items-center gap-0.5 rounded-full glass p-1 sm:h-13"
    >
      {OPTIONS.map(({ value, label, icon: Icon }) => {
        const active = optimistic === value
        return (
          <button
            key={value}
            type="button"
            onClick={() => choose(value)}
            aria-pressed={active}
            aria-label={label}
            title={label}
            className={cn(
              'grid aspect-square h-full place-items-center rounded-full transition duration-200 active:scale-90',
              active
                ? 'bg-white text-ink-950'
                : 'text-zinc-300 hover:bg-white/10 hover:text-white',
            )}
          >
            <Icon
              aria-hidden="true"
              className={cn(
                'size-[1.15rem] transition-transform duration-300 ease-out-expo',
                active && 'scale-110',
                active && value === 2 && 'fill-current text-rose-500',
              )}
            />
          </button>
        )
      })}
    </div>
  )
}
