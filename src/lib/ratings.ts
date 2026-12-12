import 'server-only'
import { db } from '@/db'
import { ratings } from '@/db/schema'
import type { MediaType, Title } from '@/lib/media'
import { and, desc, eq, inArray } from 'drizzle-orm'

export type Rating = -1 | 1 | 2

export async function getRating(
  userId: string,
  type: MediaType,
  id: number,
): Promise<Rating | null> {
  const [row] = await db
    .select({ rating: ratings.rating })
    .from(ratings)
    .where(
      and(
        eq(ratings.userId, userId),
        eq(ratings.mediaType, type),
        eq(ratings.mediaId, id),
      ),
    )
    .limit(1)
  return row?.rating ?? null
}

/** The user's most recently liked or loved titles. */
export async function getRecentlyLiked(userId: string, limit: number) {
  return db
    .select({
      type: ratings.mediaType,
      id: ratings.mediaId,
      title: ratings.title,
      rating: ratings.rating,
    })
    .from(ratings)
    .where(and(eq(ratings.userId, userId), inArray(ratings.rating, [1, 2])))
    .orderBy(desc(ratings.updatedAt))
    .limit(limit)
}

/** Keys (`type-id`) of every title the user marked "Not for me". */
export async function getDislikedKeys(userId: string) {
  const rows = await db
    .select({ type: ratings.mediaType, id: ratings.mediaId })
    .from(ratings)
    .where(and(eq(ratings.userId, userId), eq(ratings.rating, -1)))
  return new Set(rows.map(titleKey))
}

export const titleKey = (t: Pick<Title, 'type' | 'id'>) => `${t.type}-${t.id}`
