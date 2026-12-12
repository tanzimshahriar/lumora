import { tmdbImage, titleHref, type Title } from '@/lib/media'
import Image from 'next/image'
import Link from 'next/link'
import { RowHeading, rowId } from './Row'
import { RowScroller } from './RowScroller'

/** A Top 10 row: posters paired with oversized outlined rank numbers. */
export function RankedRow({
  label,
  titles,
}: {
  label: string
  titles: Title[]
}) {
  const id = rowId(label)
  return (
    <section aria-labelledby={id}>
      <RowHeading id={id} label={label} />
      <RowScroller label={label}>
        {titles.map((title, index) => {
          const poster = tmdbImage(title.posterPath)
          return (
            <li key={`${title.type}-${title.id}`} className="snap-start">
              <Link
                href={titleHref(title)}
                className="group/card flex shrink-0 items-end rounded-xl outline-offset-4"
              >
                <span
                  aria-hidden="true"
                  className="-mr-[0.14em] font-display text-[clamp(6.5rem,12vw,11rem)] leading-[0.72] tracking-[-0.06em] text-ink-950 transition duration-500 [-webkit-text-stroke:2px_rgb(255_255_255/0.4)] group-hover/card:[-webkit-text-stroke-color:var(--color-accent)]"
                >
                  {index + 1}
                </span>
                <span className="sr-only">
                  Number {index + 1}: {title.title}
                </span>
                <span className="relative aspect-[2/3] w-[clamp(6.5rem,10.5vw,9.5rem)] overflow-hidden rounded-xl bg-ink-800 shadow-xl ring-1 shadow-black/60 ring-white/[0.08] transition duration-500 ease-out-expo ring-inset group-hover/card:-translate-y-1 group-hover/card:ring-white/25">
                  {poster && (
                    <Image
                      src={poster}
                      alt=""
                      fill
                      sizes="(min-width: 1440px) 152px, (min-width: 640px) 11vw, 104px"
                      className="object-cover transition duration-700 ease-out-expo group-hover/card:scale-[1.06]"
                    />
                  )}
                </span>
              </Link>
            </li>
          )
        })}
      </RowScroller>
    </section>
  )
}
