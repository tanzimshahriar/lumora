'use client'

import { removeFromContinueWatching } from '@/lib/actions'
import type { MediaType } from '@/lib/media'
import { X } from 'lucide-react'
import { useTransition } from 'react'

export function RemoveProgressButton({
  type,
  id,
  title,
}: {
  type: MediaType
  id: number
  title: string
}) {
  const [pending, startTransition] = useTransition()
  const label = `Remove ${title} from Continue watching`

  return (
    <button
      type="button"
      disabled={pending}
      aria-label={label}
      title="Remove from row"
      onClick={() =>
        startTransition(() => removeFromContinueWatching({ type, id }))
      }
      className="grid size-9 place-items-center rounded-full glass bg-black/40 text-white transition hover:scale-110 hover:bg-black/60 active:scale-95 disabled:opacity-50"
    >
      <X aria-hidden="true" className="size-4" />
    </button>
  )
}
