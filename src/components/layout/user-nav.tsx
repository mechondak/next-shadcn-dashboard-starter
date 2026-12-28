'use client';

import { Button } from '@/components/ui/button';
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { UserAvatarProfile } from '@/components/user-avatar-profile';
import { authClient } from '@/lib/auth/client';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

type User = { name?: string | null; email?: string | null; image?: string | null };

export function UserNav() {
  const [user, setUser] = useState<User | null>(null);
  const router = useRouter();
  useEffect(() => {
    let active = true;
    authClient.getSession().then(({ data }) => { if (active) setUser((data?.user as User | undefined) ?? null); });
    return () => { active = false; };
  }, []);
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger render={<Button variant='ghost' className='relative h-8 w-8 rounded-full' />}>
        <UserAvatarProfile user={{ fullName: user.name, imageUrl: user.image ?? undefined, emailAddresses: user.email ? [{ emailAddress: user.email }] : [] }} />
      </DropdownMenuTrigger>
      <DropdownMenuContent className='w-56' align='end' sideOffset={10}>
        <DropdownMenuGroup><DropdownMenuLabel className='font-normal'>
          <div className='flex flex-col space-y-1'><p className='text-sm leading-none font-medium'>{user.name}</p><p className='text-muted-foreground text-xs leading-none'>{user.email}</p></div>
        </DropdownMenuLabel></DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push('/dashboard/profile')}>پروفایل</DropdownMenuItem>
          <DropdownMenuItem onClick={() => router.push('/dashboard/settings')}>تنظیمات</DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={async () => { await authClient.signOut(); router.replace('/auth/sign-in'); router.refresh(); }}>خروج امن</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}