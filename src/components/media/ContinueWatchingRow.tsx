import { watchHref } from '@/lib/media'
import type { InProgress } from '@/lib/viewing'
import { RemoveProgressButton } from './RemoveProgressButton'
import { RowHeading } from './Row'
import { RowScroller } from './RowScroller'
import { TitleCard } from './TitleCard'

const LABEL = 'Continue watching'

export function ContinueWatchingRow({ items }: { items: InProgress[] }) {
  return (
    <section aria-labelledby="row-continue-watching">
      <RowHeading id="row-continue-watching" label={LABEL} />
      <RowScroller label={LABEL}>
        {items.map(({ title, progress }) => (
          <li
            key={`${title.type}-${title.id}`}
            className="group relative snap-start"
          >
            <TitleCard
              title={title}
              href={watchHref(title)}
              progress={progress}
            />
            <div className="absolute top-2 right-2 opacity-0 transition group-focus-within:opacity-100 group-hover:opacity-100 pointer-coarse:opacity-100">
              <RemoveProgressButton
                type={title.type}
                id={title.id}
                title={title.title}
              />
            </div>
          </li>
        ))}
      </RowScroller>
    </section>
  )
}
