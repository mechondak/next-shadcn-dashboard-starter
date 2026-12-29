import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';
export const dynamic='force-dynamic';
export async function GET(req:Request) {
 const session=await getAdminSession(); if(!session)return NextResponse.json({error:'دسترسی مجاز نیست.'},{status:403});
 const url=new URL(req.url); const grade=z.coerce.number().int().min(2).max(12).safeParse(url.searchParams.get('grade'));
 if(!grade.success)return NextResponse.json({error:'پایه باید بین ۲ تا ۱۲ باشد.'},{status:400});
 const type=url.searchParams.get('type');
 const sql=neon(process.env.DANOO_DATABASE_URL!);
 const rows=await sql`SELECT id,skill_id,grade_level,subject_id,asset_type,title,description,language_code,source_url,duration_seconds,engagement_tags,learning_objectives,accessibility
 FROM danoob.learning_content_assets
 WHERE grade_level=${grade.data} AND review_status='approved' AND rights_status IN ('original','licensed','public_domain','permission_granted')
 AND (${type}::text IS NULL OR asset_type=${type})
 ORDER BY created_at DESC LIMIT 100`;
 return NextResponse.json({assets:rows});
}
