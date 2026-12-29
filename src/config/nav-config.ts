import type { NavGroup } from '@/types';

export const navGroups: NavGroup[] = [
  {
    label: 'شخصی‌سازی',
    items: [
      { title: 'ویجت‌های صفحه اصلی', url: '/dashboard/widgets', icon: 'forms', isActive: false, items: [] }
    ]
  },
  {
    label: 'داشبورد',
    items: [
      { title: 'نمای کلی', url: '/dashboard/overview', icon: 'dashboard', isActive: true, shortcut: ['d', 'd'], items: [] }
    ]
  },
  {
    label: 'ساختار سازمانی',
    items: [
      { title: 'مدارس دانوب', url: '/dashboard/schools', icon: 'workspace', isActive: false, items: [] },
      { title: 'اعضا و نقش‌ها', url: '/dashboard/workspaces/team', icon: 'teams', isActive: false, items: [] }
    ]
  },
  {
    label: 'صف‌های عملیاتی',
    items: [
      { title: 'درخواست‌های ثبت‌نام', url: '/dashboard/enrollment-requests', icon: 'teams', isActive: false, items: [] },
      { title: 'صف پردازش کتاب‌ها', url: '/dashboard/curriculum/processing', icon: 'settings', isActive: false, items: [] },
      { title: 'بازبینی محتوای آموزشی', url: '/dashboard/curriculum/review', icon: 'page', isActive: false, items: [] },
      { title: 'نظارت و پیگیری محرمانه', url: '/dashboard/safety', icon: 'lock', isActive: false, items: [] }
    ]
  },
  {
    label: 'محتوای آموزشی',
    items: [
      { title: 'کتاب‌های درسی', url: '/dashboard/curriculum/books', icon: 'page', isActive: false, items: [] },
      { title: 'بانک مهارت‌ها', url: '/dashboard/curriculum/skills', icon: 'forms', isActive: false, items: [] }
    ]
  },
  {
    label: 'مدیریت آموزشی',
    items: [
      { title: 'دانش‌آموزان', url: '/dashboard/students', icon: 'teams', isActive: false, items: [] },
      { title: 'استودیوی مربی دانوب', url: '/dashboard/coach', icon: 'sparkles', isActive: false, items: [] }
    ]
  },
  {
    label: 'مدیریت سامانه',
    items: [
      { title: 'مدیریت کاربران', url: '/dashboard/users', icon: 'account', shortcut: ['u', 'u'], isActive: false, items: [] },
      { title: 'تنظیمات', url: '/dashboard/settings', icon: 'settings', shortcut: ['s', 's'], isActive: false, items: [] }
    ]
  }
];
