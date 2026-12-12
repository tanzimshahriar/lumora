'use server'

import { db } from '@/db'
import { ratings, users, viewingProgress, watchlist } from '@/db/schema'
import { DEMO_EMAIL } from '@/lib/site'
import { requireUser } from '@/lib/auth/session'
import { getTitle } from '@/lib/tmdb'
import { FINISHED_AT, progressShare } from '@/lib/viewing'
import { hash } from 'bcryptjs'
import { and, eq } from 'drizzle-orm'
import { refresh } from 'next/cache'
import { z } from 'zod'

const watchlistInput = z.object({
  type: z.enum(['movie', 'tv']),
  id: z.number().int().positive(),
  saved: z.boolean(),
})

/** Idempotently adds or removes a title, so double clicks can't desync. */
export async function setWatchlisted(input: z.input<typeof watchlistInput>) {
  const user = await requireUser()
  const { type, id, saved } = watchlistInput.parse(input)
  const match = and(
    eq(watchlist.userId, user.id),
    eq(watchlist.mediaType, type),
    eq(watchlist.mediaId, id),
  )

  if (saved) {
    // Look the title up server-side rather than trusting client-sent fields.
    const title = await getTitle(type, id)
    if (!title) throw new Error('Title not found')
    await db
      .insert(watchlist)
      .values({
        userId: user.id,
        mediaType: type,
        mediaId: id,
        title: title.title,
        posterPath: title.posterPath,
        backdropPath: title.backdropPath,
      })
      .onConflictDoNothing()
  } else {
    await db.delete(watchlist).where(match)
  }

  refresh()
  return { saved }
}

const titleRef = z.object({
  type: z.enum(['movie', 'tv']),
  id: z.number().int().positive(),
})

const progressInput = titleRef.extend({
  videoKey: z.string().regex(/^[\w-]{6,32}$/),
  position: z.number().int().nonnegative(),
  duration: z.number().int().positive(),
})

/**
 * Records where the user is in a trailer. Called while it plays, so it
 * doesn't refresh the page; finished videos drop out of Continue watching.
 */
export async function saveProgress(input: z.input<typeof progressInput>) {
  const user = await requireUser()
  const { type, id, videoKey, position, duration } = progressInput.parse(input)
  const match = and(
    eq(viewingProgress.userId, user.id),
    eq(viewingProgress.mediaType, type),
    eq(viewingProgress.mediaId, id),
  )

  if (
    progressShare(position, duration) >= FINISHED_AT ||
    duration - position < 5
  ) {
    await db.delete(viewingProgress).where(match)
    return
  }
  // A few seconds in is a bounce, not something to come back to.
  if (position < 5) return

  const values = {
    videoKey,
    positionSeconds: position,
    durationSeconds: duration,
    updatedAt: new Date(),
  }
  const updated = await db
    .update(viewingProgress)
    .set(values)
    .where(match)
    .returning({ id: viewingProgress.mediaId })
  if (updated.length > 0) return

  const title = await getTitle(type, id)
  if (!title) throw new Error('Title not found')
  await db
    .insert(viewingProgress)
    .values({
      userId: user.id,
      mediaType: type,
      mediaId: id,
      title: title.title,
      posterPath: title.posterPath,
      backdropPath: title.backdropPath,
      ...values,
    })
    .onConflictDoUpdate({
      target: [
        viewingProgress.userId,
        viewingProgress.mediaType,
        viewingProgress.mediaId,
      ],
      set: values,
    })
}

export async function removeFromContinueWatching(
  input: z.input<typeof titleRef>,
) {
  const user = await requireUser()
  const { type, id } = titleRef.parse(input)
  await db
    .delete(viewingProgress)
    .where(
      and(
        eq(viewingProgress.userId, user.id),
        eq(viewingProgress.mediaType, type),
        eq(viewingProgress.mediaId, id),
      ),
    )
  refresh()
}

const ratingInput = titleRef.extend({
  rating: z.union([z.literal(-1), z.literal(1), z.literal(2)]).nullable(),
})

/** Sets the user's rating for a title; `null` clears it. */
export async function rateTitle(input: z.input<typeof ratingInput>) {
  const user = await requireUser()
  const { type, id, rating } = ratingInput.parse(input)

  if (rating === null) {
    await db
      .delete(ratings)
      .where(
        and(
          eq(ratings.userId, user.id),
          eq(ratings.mediaType, type),
          eq(ratings.mediaId, id),
        ),
      )
  } else {
    const title = await getTitle(type, id)
    if (!title) throw new Error('Title not found')
    await db
      .insert(ratings)
      .values({
        userId: user.id,
        mediaType: type,
        mediaId: id,
        title: title.title,
        rating,
      })
      .onConflictDoUpdate({
        target: [ratings.userId, ratings.mediaType, ratings.mediaId],
        set: { rating, title: title.title, updatedAt: new Date() },
      })
  }

  refresh()
  return { rating }
}

const signUpInput = z.object({
  name: z.string().trim().min(1, 'Please enter your name.').max(80),
  email: z
    .email('Enter a valid email address.')
    .transform((email) => email.toLowerCase())
    .refine((email) => email !== DEMO_EMAIL, 'This email is reserved.'),
  password: z
    .string()
    .min(8, 'Use at least 8 characters.')
    .max(72, 'Use 72 characters or fewer.'),
})

export type SignUpField = keyof z.input<typeof signUpInput>
export type SignUpResult =
  { ok: true } | { ok: false; errors: Partial<Record<SignUpField, string>> }

export async function signUp(
  input: z.input<typeof signUpInput>,
): Promise<SignUpResult> {
  const parsed = signUpInput.safeParse(input)
  if (!parsed.success) {
    const errors: Partial<Record<SignUpField, string>> = {}
    for (const issue of parsed.error.issues) {
      const field = issue.path[0] as SignUpField
      errors[field] ??= issue.message
    }
    return { ok: false, errors }
  }

  const { name, email, password } = parsed.data
  const created = await db
    .insert(users)
    .values({
      id: crypto.randomUUID(),
      name,
      email,
      password: await hash(password, 12),
    })
    .onConflictDoNothing({ target: users.email })
    .returning({ id: users.id })

  if (created.length === 0) {
    return {
      ok: false,
      errors: { email: 'An account with this email already exists.' },
    }
  }
  return { ok: true }
}
