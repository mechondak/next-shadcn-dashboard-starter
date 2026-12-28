import PageContainer from '@/components/layout/page-container';
import { ActivityTile, ChannelsTile, GoalTile, KpiTile, TopProductsTile } from '@/features/overview/components/overview-tiles';
import React from 'react';

export default async function OverViewLayout({ sales, pie_stats, bar_stats, area_stats }: {
  sales: React.ReactNode;
  pie_stats: React.ReactNode;
  bar_stats: React.ReactNode;
  area_stats: React.ReactNode;
}) {
  return (
    <PageContainer>
      <div className='flex flex-1 flex-col gap-4'>
        <div>
          <h2 className='text-2xl font-bold tracking-tight'>نمای کلی دانوب</h2>
          <p className='text-muted-foreground text-sm'>نمای مدیریتی سامانه؛ اتصال شاخص‌های واقعی آموزشی در مرحله بعد تکمیل می‌شود.</p>
        </div>
        <div className='grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-flow-dense lg:grid-cols-4'>
          <div className='md:col-span-2 lg:row-span-2'>{area_stats}</div>
          <KpiTile kpiKey='customers' />
          <KpiTile kpiKey='accounts' />
          <GoalTile />
          <KpiTile kpiKey='orders' bars />
          <ChannelsTile className='md:col-span-2' />
          <div>{pie_stats}</div>
          <div>{sales}</div>
          <div className='md:col-span-2'>{bar_stats}</div>
          <ActivityTile />
          <TopProductsTile />
        </div>
      </div>
    </PageContainer>
  );
}