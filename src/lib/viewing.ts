import 'server-only'
import { db } from '@/db'
import { viewingProgress } from '@/db/schema'
import type { MediaType, Title } from '@/lib/media'
import { and, desc, eq } from 'drizzle-orm'

export interface InProgress {
  title: Title
  /** 0–1 share of the video watched. */
  progress: number
}

/** A video counts as finished, and leaves Continue watching, past this. */
export const FINISHED_AT = 0.95

export const progressShare = (position: number, duration: number) =>
  duration > 0 ? Math.min(position / duration, 1) : 0

export async function getContinueWatching(
  userId: string,
): Promise<InProgress[]> {
  const rows = await db
    .select()
    .from(viewingProgress)
    .where(eq(viewingProgress.userId, userId))
    .orderBy(desc(viewingProgress.updatedAt))
    .limit(20)

  return rows.map((row) => ({
    title: {
      id: row.mediaId,
      type: row.mediaType,
      title: row.title,
      overview: '',
      posterPath: row.posterPath,
      backdropPath: row.backdropPath,
      year: null,
      rating: null,
      genres: [],
    },
    progress: progressShare(row.positionSeconds, row.durationSeconds),
  }))
}

export async function getProgress(userId: string, type: MediaType, id: number) {
  const [row] = await db
    .select({
      videoKey: viewingProgress.videoKey,
      position: viewingProgress.positionSeconds,
      duration: viewingProgress.durationSeconds,
    })
    .from(viewingProgress)
    .where(
      and(
        eq(viewingProgress.userId, userId),
        eq(viewingProgress.mediaType, type),
        eq(viewingProgress.mediaId, id),
      ),
    )
    .limit(1)
  return row ?? null
}
