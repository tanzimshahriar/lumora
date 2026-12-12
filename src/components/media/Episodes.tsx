import { cn } from '@/lib/cn'
import { formatRuntime, tmdbImage } from '@/lib/media'
import { getSeasonEpisodes, type SeasonSummary } from '@/lib/tmdb'
import { Tv } from 'lucide-react'
import Image from 'next/image'
import Link from 'next/link'
import { Suspense } from 'react'

const dateFormat = new Intl.DateTimeFormat('en', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  timeZone: 'UTC',
})

/** Season picker plus the selected season's episode list. */
export function Episodes({
  id,
  basePath,
  seasons,
  current,
}: {
  id: number
  basePath: string
  seasons: SeasonSummary[]
  current: SeasonSummary
}) {
  return (
    <section
      id="episodes"
      aria-labelledby="episodes-heading"
      className="container-app scroll-mt-24"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h2
          id="episodes-heading"
          className="text-lg font-semibold tracking-tight text-white sm:text-xl"
        >
          Episodes
        </h2>
        <p className="text-sm text-zinc-400">
          {current.name} · {current.episodeCount} episode
          {current.episodeCount === 1 ? '' : 's'}
        </p>
      </div>

      {seasons.length > 1 && (
        <nav aria-label="Seasons" className="-mx-(--gutter) mt-4">
          <ul className="no-scrollbar flex gap-2 overflow-x-auto px-(--gutter) pb-1">
            {seasons.map((season) => {
              const active = season.number === current.number
              return (
                <li key={season.number} className="shrink-0">
                  <Link
                    href={`${basePath}?season=${season.number}`}
                    scroll={false}
                    replace
                    aria-current={active ? 'page' : undefined}
                    className={cn(
                      'block rounded-full px-4 py-2 text-sm font-medium whitespace-nowrap transition',
                      active
                        ? 'bg-white text-ink-950'
                        : 'bg-white/[0.06] text-zinc-300 ring-1 ring-white/10 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    {season.name}
                  </Link>
                </li>
              )
            })}
          </ul>
        </nav>
      )}

      <Suspense key={current.number} fallback={<EpisodeListSkeleton />}>
        <EpisodeList id={id} season={current.number} />
      </Suspense>
    </section>
  )
}

async function EpisodeList({ id, season }: { id: number; season: number }) {
  const episodes = await getSeasonEpisodes(id, season).catch((error) => {
    console.error(`Failed to load season ${season} of tv/${id}`, error)
    return null
  })

  if (!episodes?.length) {
    return (
      <p className="mt-6 rounded-2xl border border-dashed border-white/10 px-6 py-10 text-center text-zinc-400">
        Episode details aren’t available for this season yet.
      </p>
    )
  }

  const today = new Date().toISOString().slice(0, 10)

  return (
    <ol className="mt-4 divide-y divide-white/[0.06]">
      {episodes.map((episode) => {
        const still = tmdbImage(episode.stillPath)
        const upcoming = episode.airDate && episode.airDate > today
        const meta = [
          episode.runtime ? formatRuntime(episode.runtime) : null,
          episode.airDate
            ? `${upcoming ? 'Airs ' : ''}${dateFormat.format(new Date(episode.airDate))}`
            : null,
        ].filter(Boolean)

        return (
          <li
            key={episode.number}
            className="grid grid-cols-[auto_1fr] items-start gap-4 py-5 sm:grid-cols-[2.5rem_auto_1fr] sm:gap-6"
          >
            <span
              aria-hidden="true"
              className="hidden self-center text-center font-display text-3xl text-zinc-500 sm:block"
            >
              {episode.number}
            </span>
            <div className="relative aspect-video w-32 shrink-0 overflow-hidden rounded-lg bg-ink-800 ring-1 ring-white/[0.06] sm:w-48 lg:w-56">
              {still ? (
                <Image
                  src={still}
                  alt=""
                  fill
                  sizes="(min-width: 1024px) 224px, (min-width: 640px) 192px, 128px"
                  className={cn('object-cover', upcoming && 'opacity-50')}
                />
              ) : (
                <Tv
                  aria-hidden="true"
                  className="absolute inset-0 m-auto size-6 text-zinc-600"
                />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="font-medium text-white">
                <span className="sm:sr-only">{episode.number}. </span>
                {episode.name}
              </h3>
              {meta.length > 0 && (
                <p className="mt-0.5 text-xs text-zinc-500">
                  {meta.join(' · ')}
                </p>
              )}
              {episode.overview && (
                <p className="mt-2 line-clamp-2 text-sm/relaxed text-pretty text-zinc-400 sm:line-clamp-3">
                  {episode.overview}
                </p>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

function EpisodeListSkeleton() {
  return (
    <div aria-hidden="true" className="mt-4 space-y-5 py-5">
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className="flex gap-4 sm:gap-6">
          <div className="aspect-video w-32 shrink-0 animate-pulse rounded-lg bg-ink-800 sm:ml-[4rem] sm:w-48 lg:w-56" />
          <div className="flex-1 space-y-2 pt-1">
            <div className="h-4 w-48 animate-pulse rounded bg-ink-700" />
            <div className="h-3 w-24 animate-pulse rounded bg-ink-800" />
            <div className="h-3 w-full max-w-lg animate-pulse rounded bg-ink-800" />
          </div>
        </div>
      ))}
    </div>
  )
}
