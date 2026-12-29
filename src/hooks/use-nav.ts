import type { NavGroup, NavItem } from '@/types';

/** Navigation visibility is a UX convenience only. Every data operation is protected server-side. */
export function useFilteredNavItems(items: NavItem[]) {
  return items;
}

export function useFilteredNavGroups(groups: NavGroup[]) {
  return groups;
}