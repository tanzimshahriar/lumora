import { Bookmark, Film, Flame, House, Search, Tv } from 'lucide-react'

export const navItems = [
  { href: '/browse', label: 'Home', icon: House },
  { href: '/movies', label: 'Films', icon: Film },
  { href: '/tv-shows', label: 'Series', icon: Tv },
  { href: '/new', label: 'New & Popular', icon: Flame },
  { href: '/my-list', label: 'My List', icon: Bookmark },
]

export const mobileNavItems = [
  ...navItems.slice(0, 3),
  { ...navItems[3], label: 'New' },
  { href: '/search', label: 'Search', icon: Search },
  navItems[4],
]
