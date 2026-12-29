'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { authClient } from '@/lib/auth/client';
import { navGroups } from '@/config/nav-config';
import { Icons } from '@/components/icons';
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem,
  DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import {
  Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupLabel,
  SidebarHeader, SidebarMenu, SidebarMenuButton, SidebarMenuItem, useSidebar
} from '@/components/ui/sidebar';
import type { NavGroup, NavItem } from '@/types';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

type AuthUser = { name?: string | null; email?: string | null; image?: string | null };

const itemClass = 'text-sidebar-foreground/80 hover:bg-sidebar-accent/30 hover:text-sidebar-foreground data-active:bg-sidebar-accent data-active:font-medium data-active:text-sidebar-accent-foreground data-active:hover:bg-sidebar-accent [&>svg]:text-sidebar-foreground/60 data-active:[&>svg:first-child]:text-sidebar-primary';

export default function AppSidebar() {
  const pathname = usePathname();
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    authClient.getSession().then(({ data }) => {
      if (mounted) setUser((data?.user as AuthUser | undefined) ?? null);
    }).catch(() => {
      if (mounted) setUser(null);
    }).finally(() => {
      if (mounted) setLoading(false);
    });
    return () => { mounted = false; };
  }, []);

  async function handleSignOut() {
    await authClient.signOut();
    router.replace('/auth/sign-in');
    router.refresh();
  }

  const groups = navGroups;
  const activeUrl = getActiveUrl(pathname, groups);

  return (
    <Sidebar side='right' collapsible='icon' variant='sidebar'>
      <SidebarHeader className='group-data-[collapsible=icon]:px-1'>
        <SidebarMenu><SidebarMenuItem>
          <SidebarMenuButton render={<Link href='/dashboard/overview' aria-label='دانوب' />} size='lg'>
            <span className='flex size-8 shrink-0 items-center justify-center rounded-lg bg-sidebar-primary text-lg font-black text-sidebar-primary-foreground'>د</span>
            <span className='truncate text-base font-bold'>دانوب</span>
            <span className='text-muted-foreground ms-auto text-[10px] font-semibold tracking-widest'>ADMIN</span>
          </SidebarMenuButton>
        </SidebarMenuItem></SidebarMenu>
      </SidebarHeader>

      <SidebarContent className='overflow-x-hidden'>
        {groups.map((group: NavGroup) => (
          <SidebarGroup key={group.label || 'ungrouped'} className='group-data-[collapsible=icon]:px-1'>
            {group.label && <SidebarGroupLabel className='group-data-[collapsible=icon]:pointer-events-none'>{group.label}</SidebarGroupLabel>}
            <SidebarMenu className='gap-0.5'>
              {group.items.map((item: NavItem) => <NavMainItem key={item.title} item={item} activeUrl={activeUrl} />)}
            </SidebarMenu>
          </SidebarGroup>
        ))}
      </SidebarContent>

      <SidebarFooter className='group-data-[collapsible=icon]:px-1'>
        <SidebarMenu><SidebarMenuItem><DropdownMenu>
          <DropdownMenuTrigger render={
            <SidebarMenuButton size='lg' className='data-popup-open:bg-sidebar-accent'>
              <Avatar className='size-8 rounded-lg'>
                <AvatarImage src={user?.image ?? undefined} alt={user?.name ?? 'کاربر'} />
                <AvatarFallback className='rounded-lg'>{user?.name?.slice(0, 1) ?? 'ک'}</AvatarFallback>
              </Avatar>
              <span className='grid min-w-0 flex-1 text-start text-sm leading-tight'>
                <span className='truncate font-medium'>{loading ? 'در حال بارگذاری...' : user?.name ?? 'کاربر دانوب'}</span>
                <span className='text-muted-foreground truncate text-xs'>{user?.email ?? ''}</span>
              </span>
              <Icons.chevronsUpDown className='text-muted-foreground ms-auto size-4' />
            </SidebarMenuButton>
          } />
          <DropdownMenuContent side='right' align='end' sideOffset={8} className='w-64'>
            <DropdownMenuGroup><DropdownMenuLabel className='font-normal'>
              <div className='grid gap-1'><span className='truncate font-medium'>{user?.name ?? 'کاربر دانوب'}</span><span className='text-muted-foreground truncate text-xs'>{user?.email ?? ''}</span></div>
            </DropdownMenuLabel></DropdownMenuGroup>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}><Icons.account /> پروفایل</DropdownMenuItem>
            <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}><Icons.settings /> تنظیمات</DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleSignOut}><Icons.logout /> خروج امن</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu></SidebarMenuItem></SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}

function matchesPath(pathname: string, url: string) {
  return pathname === url || (url !== '/' && url !== '#' && pathname.startsWith(`${url}/`));
}

function getActiveUrl(pathname: string, groups: NavGroup[]) {
  const urls = groups.flatMap((group) => group.items.flatMap((item) => [item.url, ...(item.items ?? []).map((child) => child.url)]));
  return urls.reduce<string | undefined>((best, url) => matchesPath(pathname, url) && url.length > (best?.length ?? 0) ? url : best, undefined);
}

function NavMainItem({ item, activeUrl }: { item: NavItem; activeUrl?: string }) {
  const { isMobile, setOpenMobile } = useSidebar();
  const Icon = item.icon ? Icons[item.icon] : Icons.logo;
  const active = item.url === activeUrl;
  const href = item.url === '#' ? '/dashboard/overview' : item.url;
  return (
    <SidebarMenuItem>
      <SidebarMenuButton render={<Link href={href} aria-label={item.title} aria-current={active ? 'page' : undefined} />}
        tooltip={item.title} isActive={active} className={itemClass}
        onClick={() => { if (isMobile) setOpenMobile(false); }}>
        <Icon /><span>{item.title}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}