import PageContainer from '@/components/layout/page-container';
import CoachStudio from '@/features/coach/components/coach-studio';
export const metadata={title:'استودیوی مربی دانوب | دانوب'};
export const dynamic='force-dynamic';
export default function CoachPage(){return <PageContainer pageTitle='استودیوی مربی دانوب' pageDescription='اجرای چرخه یادگیری، مشاهده شواهد، برنامه شخصی و انگیزش دانش‌آموز در محیط آزمایشی توسعه.'><CoachStudio /></PageContainer>;}
