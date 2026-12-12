import {
  index,
  integer,
  pgTable,
  primaryKey,
  smallint,
  text,
  timestamp,
  uniqueIndex,
  varchar,
} from 'drizzle-orm/pg-core'

export const users = pgTable(
  'users',
  {
    id: varchar('id', { length: 255 }).primaryKey().notNull(),
    name: varchar('name', { length: 255 }),
    email: varchar('email', { length: 255 }).notNull(),
    password: varchar('password', { length: 255 }),
    emailVerified: timestamp('emailVerified'),
    image: varchar('image', { length: 255 }),
    created_at: timestamp('created_at').notNull().defaultNow(),
    updatedAt: timestamp('updatedAt')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (user) => [uniqueIndex('users__email__idx').on(user.email)],
).enableRLS()

export const watchlist = pgTable(
  'watchlist',
  {
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mediaType: varchar('media_type', { length: 8 })
      .$type<'movie' | 'tv'>()
      .notNull(),
    mediaId: integer('media_id').notNull(),
    // Snapshot of the title so My List renders without calling TMDB.
    title: text('title').notNull(),
    posterPath: text('poster_path'),
    backdropPath: text('backdrop_path'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (item) => [
    primaryKey({ columns: [item.userId, item.mediaType, item.mediaId] }),
    index('watchlist__user_created__idx').on(item.userId, item.createdAt),
  ],
).enableRLS()

export type WatchlistItem = typeof watchlist.$inferSelect

/** Where each user stopped in a title's trailer, for "Continue watching". */
export const viewingProgress = pgTable(
  'viewing_progress',
  {
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mediaType: varchar('media_type', { length: 8 })
      .$type<'movie' | 'tv'>()
      .notNull(),
    mediaId: integer('media_id').notNull(),
    title: text('title').notNull(),
    posterPath: text('poster_path'),
    backdropPath: text('backdrop_path'),
    // A title's trailer can change; only resume the video that was playing.
    videoKey: varchar('video_key', { length: 32 }).notNull(),
    positionSeconds: integer('position_seconds').notNull(),
    durationSeconds: integer('duration_seconds').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (item) => [
    primaryKey({ columns: [item.userId, item.mediaType, item.mediaId] }),
    index('viewing_progress__user_updated__idx').on(
      item.userId,
      item.updatedAt,
    ),
  ],
).enableRLS()

/** -1 = not for me, 1 = like, 2 = love. Clearing a rating deletes the row. */
export const ratings = pgTable(
  'ratings',
  {
    userId: varchar('user_id', { length: 255 })
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    mediaType: varchar('media_type', { length: 8 })
      .$type<'movie' | 'tv'>()
      .notNull(),
    mediaId: integer('media_id').notNull(),
    title: text('title').notNull(),
    rating: smallint('rating').$type<-1 | 1 | 2>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (item) => [
    primaryKey({ columns: [item.userId, item.mediaType, item.mediaId] }),
    index('ratings__user_updated__idx').on(item.userId, item.updatedAt),
  ],
).enableRLS()
