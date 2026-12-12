import { RankedRow } from '@/components/media/RankedRow'
import { RowSkeleton } from '@/components/media/Row'
import { WatchlistButton } from '@/components/media/WatchlistButton'
import { buttonStyles } from '@/components/ui/button'
import { requireUser } from '@/lib/auth/session'
import { mediaLabel, titleHref, tmdbImage, type MediaType } from '@/lib/media'
import { getTop10, getUpcoming, isTmdbConfigured } from '@/lib/tmdb'
import { getWatchlistKeys } from '@/lib/watchlist'
import { CalendarClock, Info } from 'lucide-react'
import type { Metadata } from 'next'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'

export const metadata: Metadata = { title: 'New & Popular' }

const day = new Intl.DateTimeFormat('en', { day: 'numeric', timeZone: 'UTC' })
const month = new Intl.DateTimeFormat('en', {
  month: 'short',
  timeZone: 'UTC',
})
const longDate = new Intl.DateTimeFormat('en', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  timeZone: 'UTC',
})

export default function NewAndPopularPage() {
  return (
    <div className="pt-24 pb-20 sm:pt-32">
      <header className="mb-8 container-app">
        <h1 className="font-display text-5xl text-white sm:text-6xl">
          New &amp; Popular
        </h1>
        <p className="mt-2 text-zinc-400">
          What everyone’s watching today, and what’s arriving soon.
        </p>
      </header>

      <div className="space-y-4 sm:space-y-6">
        <Suspense fallback={<RowSkeleton variant="poster" />}>
          <Top10 scope="movie" label="Top 10 films today" />
        </Suspense>
        <Suspense fallback={<RowSkeleton variant="poster" />}>
          <Top10 scope="tv" label="Top 10 series today" />
        </Suspense>
      </div>

      <section
        aria-labelledby="coming-soon"
        className="mt-10 container-app sm:mt-14"
      >
        <h2
          id="coming-soon"
          className="flex items-center gap-2 text-lg font-semibold tracking-tight text-white sm:text-xl"
        >
          <CalendarClock aria-hidden="true" className="size-5 text-accent" />
          Coming soon
        </h2>
        <Suspense fallback={<ComingSoonSkeleton />}>
          <ComingSoon />
        </Suspense>
      </section>
    </div>
  )
}

async function Top10({ scope, label }: { scope: MediaType; label: string }) {
  if (!isTmdbConfigured()) return null
  const titles = await getTop10(scope).catch((error) => {
    console.error(`Failed to load Top 10 (${scope})`, error)
    return []
  })
  if (titles.length === 0) return null
  return <RankedRow label={label} titles={titles} />
}

async function ComingSoon() {
  if (!isTmdbConfigured()) return null
  const user = await requireUser()
  const [upcoming, saved] = await Promise.all([
    getUpcoming().catch((error) => {
      console.error('Failed to load upcoming titles', error)
      return []
    }),
    getWatchlistKeys(user.id),
  ])

  if (upcoming.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center text-zinc-400">
        Nothing announced for the next few weeks yet. Check back soon.
      </p>
    )
  }

  return (
    <ol className="mt-6 space-y-6 sm:space-y-8">
      {upcoming.map(({ title, releaseDate }) => {
        const date = new Date(releaseDate)
        const backdrop = tmdbImage(title.backdropPath)
        const href = titleHref(title)
        return (
          <li
            key={`${title.type}-${title.id}`}
            className="grid gap-4 sm:grid-cols-[4.5rem_1fr] sm:gap-6"
          >
            <time
              dateTime={releaseDate}
              className="hidden pt-1 text-center sm:block"
            >
              <span className="block text-xs font-semibold tracking-[0.2em] text-zinc-500 uppercase">
                {month.format(date)}
              </span>
              <span className="block font-display text-5xl leading-none text-white">
                {day.format(date)}
              </span>
            </time>

            <article className="overflow-hidden rounded-2xl bg-ink-900 ring-1 ring-white/[0.06] md:grid md:grid-cols-[minmax(0,24rem)_1fr]">
              <Link
                href={href}
                tabIndex={-1}
                aria-hidden="true"
                className="group/still relative block aspect-video overflow-hidden bg-ink-800"
              >
                {backdrop && (
                  <Image
                    src={backdrop}
                    alt=""
                    fill
                    sizes="(min-width: 768px) 384px, 100vw"
                    className="object-cover transition duration-700 ease-out-expo group-hover/still:scale-[1.04]"
                  />
                )}
              </Link>
              <div className="flex flex-col p-5 sm:p-6">
                <p className="text-xs font-semibold tracking-[0.18em] text-accent uppercase">
                  {mediaLabel(title.type)} · {longDate.format(date)}
                </p>
                <h3 className="mt-2 font-display text-3xl leading-tight text-white">
                  <Link href={href} className="hover:underline">
                    {title.title}
                  </Link>
                </h3>
                {title.overview && (
                  <p className="mt-2 line-clamp-3 text-sm/relaxed text-pretty text-zinc-400">
                    {title.overview}
                  </p>
                )}
                {title.genres.length > 0 && (
                  <p className="mt-3 text-xs text-zinc-500">
                    {title.genres.slice(0, 3).join(' · ')}
                  </p>
                )}
                <div className="mt-auto flex items-center gap-2 pt-5">
                  <WatchlistButton
                    type={title.type}
                    id={title.id}
                    initialSaved={saved.has(`${title.type}-${title.id}`)}
                    variant="icon"
                  />
                  <Link
                    href={href}
                    className={buttonStyles({ variant: 'ghost', size: 'md' })}
                  >
                    <Info aria-hidden="true" />
                    More info
                  </Link>
                </div>
              </div>
            </article>
          </li>
        )
      })}
    </ol>
  )
}

function ComingSoonSkeleton() {
  return (
    <div aria-hidden="true" className="mt-6 space-y-6">
      {Array.from({ length: 3 }, (_, i) => (
        <div
          key={i}
          className="h-56 animate-pulse rounded-2xl bg-ink-800 sm:ml-[6rem]"
          style={{ animationDelay: `${i * 80}ms` }}
        />
      ))}
    </div>
  )
}
