import { TrailerPlayer } from '@/components/media/TrailerPlayer'
import { buttonStyles } from '@/components/ui/button'
import { requireUser } from '@/lib/auth/session'
import {
  formatTimestamp,
  parseTitleParams,
  titleHref,
  watchHref,
} from '@/lib/media'
import { getTitleDetails, isTmdbConfigured } from '@/lib/tmdb'
import { FINISHED_AT, getProgress, progressShare } from '@/lib/viewing'
import { ArrowLeft, Clapperboard, RotateCcw } from 'lucide-react'
import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

type Props = {
  params: Promise<{ type: string; id: string }>
  searchParams: Promise<{ from?: string | string[] }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const parsed = parseTitleParams(await params)
  const details =
    parsed && isTmdbConfigured()
      ? await getTitleDetails(parsed.type, parsed.id)
      : null
  return { title: details ? `${details.title} · Trailer` : 'Trailer' }
}

export default async function WatchPage({ params, searchParams }: Props) {
  const user = await requireUser()
  if (!isTmdbConfigured()) redirect('/browse')

  const parsed = parseTitleParams(await params)
  if (!parsed) notFound()
  const [details, progress, { from }] = await Promise.all([
    getTitleDetails(parsed.type, parsed.id),
    getProgress(user.id, parsed.type, parsed.id),
    searchParams,
  ])
  if (!details) notFound()

  const back = titleHref(details)
  const resumeAt =
    from !== 'start' &&
    progress &&
    progress.videoKey === details.trailerKey &&
    progressShare(progress.position, progress.duration) < FINISHED_AT
      ? progress.position
      : 0

  return (
    <main className="fixed inset-0 bg-black">
      {details.trailerKey ? (
        <TrailerPlayer
          // Remount when starting over so the player honours the new start.
          key={resumeAt}
          type={details.type}
          id={details.id}
          videoKey={details.trailerKey}
          title={details.title}
          startAt={resumeAt}
        />
      ) : (
        <div className="grid h-full place-items-center px-6 text-center">
          <div>
            <Clapperboard
              aria-hidden="true"
              className="mx-auto size-10 text-zinc-600"
            />
            <p className="mt-5 text-lg text-white">
              No trailer is available for {details.title} yet.
            </p>
            <Link
              href={back}
              className={buttonStyles({ variant: 'glass', className: 'mt-6' })}
            >
              Back to details
            </Link>
          </div>
        </div>
      )}

      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center gap-4 bg-linear-to-b from-black/80 to-transparent p-4 pb-12 sm:p-6 sm:pb-16">
        <Link
          href={back}
          aria-label={`Back to ${details.title}`}
          className={buttonStyles({
            variant: 'glass',
            size: 'icon',
            className: 'pointer-events-auto',
          })}
        >
          <ArrowLeft aria-hidden="true" />
        </Link>
        <div className="min-w-0">
          <p className="text-xs tracking-[0.2em] text-zinc-400 uppercase">
            Now playing · Trailer
          </p>
          <p className="truncate font-display text-2xl text-white">
            {details.title}
          </p>
        </div>
        {resumeAt > 0 && (
          <Link
            href={`${watchHref(details)}?from=start`}
            replace
            className={buttonStyles({
              variant: 'glass',
              size: 'sm',
              className: 'pointer-events-auto ml-auto',
            })}
          >
            <RotateCcw aria-hidden="true" />
            <span>
              Start over
              <span className="sr-only">
                {' '}
                (resumed at {formatTimestamp(resumeAt)})
              </span>
            </span>
          </Link>
        )}
      </div>
    </main>
  )
}
