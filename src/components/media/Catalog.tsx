import { requireUser } from '@/lib/auth/session'
import type { MediaType } from '@/lib/media'
import { getDislikedKeys, getRecentlyLiked, titleKey } from '@/lib/ratings'
import {
  collections,
  getCollection,
  getRecommendations,
  getTop10,
  isTmdbConfigured,
  type CollectionId,
} from '@/lib/tmdb'
import { getContinueWatching } from '@/lib/viewing'
import { getWatchlist } from '@/lib/watchlist'
import { Suspense } from 'react'
import { ContinueWatchingRow } from './ContinueWatchingRow'
import { Hero, HeroSkeleton } from './Hero'
import { RankedRow } from './RankedRow'
import { Row, RowSkeleton } from './Row'
import type { CardVariant } from './TitleCard'

export interface CatalogRow {
  id: CollectionId
  variant?: CardVariant
}

const TOP10_LABELS = {
  all: 'Top 10 today',
  movie: 'Top 10 films today',
  tv: 'Top 10 series today',
}

/**
 * Shared layout for Home, Films and Series: a hero plus streamed rows. Home
 * is `personalized`: it adds Continue watching, My List and picks based on
 * the user's ratings.
 */
export function Catalog({
  scope,
  rows,
  personalized = false,
}: {
  scope: 'all' | MediaType
  rows: CatalogRow[]
  personalized?: boolean
}) {
  const [first, ...rest] = rows
  return (
    <>
      <Suspense fallback={<HeroSkeleton />}>
        <Hero scope={scope} />
      </Suspense>
      <div className="relative z-10 -mt-24 space-y-4 pb-16 sm:-mt-32 sm:space-y-6 lg:-mt-40">
        {personalized && (
          <Suspense>
            <ContinueWatching />
          </Suspense>
        )}
        {first && <StreamedRow {...first} />}
        <Suspense fallback={<RowSkeleton variant="poster" />}>
          <Top10Row scope={scope} />
        </Suspense>
        {personalized && (
          <>
            <Suspense>
              <WatchlistRow />
            </Suspense>
            <Suspense>
              <BecauseYouLikedRows />
            </Suspense>
          </>
        )}
        {rest.map((row) => (
          <StreamedRow key={row.id} {...row} />
        ))}
      </div>
    </>
  )
}

function StreamedRow(row: CatalogRow) {
  return (
    <Suspense fallback={<RowSkeleton variant={row.variant} />}>
      <CollectionRow {...row} />
    </Suspense>
  )
}

async function CollectionRow({ id, variant = 'backdrop' }: CatalogRow) {
  if (!isTmdbConfigured()) return null
  // One failing row shouldn't take the whole page down.
  const titles = await getCollection(id).catch((error) => {
    console.error(`Failed to load collection "${id}"`, error)
    return []
  })
  const visible = titles.filter((t) =>
    variant === 'poster' ? t.posterPath : t.backdropPath,
  )
  if (visible.length === 0) return null
  return (
    <Row label={collections[id].label} titles={visible} variant={variant} />
  )
}

async function Top10Row({ scope }: { scope: 'all' | MediaType }) {
  if (!isTmdbConfigured()) return null
  const titles = await getTop10(scope).catch((error) => {
    console.error(`Failed to load Top 10 (${scope})`, error)
    return []
  })
  if (titles.length === 0) return null
  return <RankedRow label={TOP10_LABELS[scope]} titles={titles} />
}

async function ContinueWatching() {
  const user = await requireUser()
  const items = await getContinueWatching(user.id)
  if (items.length === 0) return null
  return <ContinueWatchingRow items={items} />
}

/** One row per recently liked title, minus anything marked "Not for me". */
async function BecauseYouLikedRows() {
  if (!isTmdbConfigured()) return null
  const user = await requireUser()
  const [liked, disliked] = await Promise.all([
    getRecentlyLiked(user.id, 2),
    getDislikedKeys(user.id),
  ])

  const rows = await Promise.all(
    liked.map(async (source) => {
      const titles = await getRecommendations(source.type, source.id).catch(
        (error) => {
          console.error(`Failed to load picks for ${titleKey(source)}`, error)
          return []
        },
      )
      return {
        source,
        titles: titles.filter(
          (t) => t.backdropPath && !disliked.has(titleKey(t)),
        ),
      }
    }),
  )

  return rows
    .filter((row) => row.titles.length >= 4)
    .map(({ source, titles }) => (
      <Row
        key={titleKey(source)}
        label={`Because you ${source.rating === 2 ? 'loved' : 'liked'} ${source.title}`}
        titles={titles}
      />
    ))
}

async function WatchlistRow() {
  const user = await requireUser()
  const titles = await getWatchlist(user.id)
  if (titles.length === 0) return null
  return <Row label="My List" titles={titles} variant="poster" />
}
