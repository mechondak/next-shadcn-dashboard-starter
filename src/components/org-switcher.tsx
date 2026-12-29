'use client';

import Link from 'next/link';
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from '@/components/ui/sidebar';

export function OrgSwitcher() {
  return (
    <SidebarMenu>
      <SidebarMenuItem>
        <SidebarMenuButton render={<Link href='/dashboard/overview' />}>
          <span className='flex size-8 items-center justify-center rounded-lg bg-sidebar-primary font-black text-sidebar-primary-foreground'>د</span>
          <span className='font-semibold'>دانوب</span>
        </SidebarMenuButton>
      </SidebarMenuItem>
    </SidebarMenu>
  );
}