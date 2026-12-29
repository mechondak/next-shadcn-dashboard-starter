import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';
export const dynamic='force-dynamic';
export async function GET(_:Request,{params}:{params:Promise<{studentId:string}>}) {
 const session=await getAdminSession(); if(!session)return NextResponse.json({error:'دسترسی مجاز نیست.'},{status:403});
 const {studentId}=await params; if(!z.string().uuid().safeParse(studentId).success)return NextResponse.json({error:'شناسه نامعتبر است.'},{status:400});
 const sql=neon(process.env.DANOO_DATABASE_URL!);
 const [balance,achievements,ledger]=await Promise.all([
  sql`SELECT COALESCE(SUM(points_delta),0)::bigint AS points FROM danoob.points_ledger WHERE student_id=${studentId}`,
  sql`SELECT a.code,a.title,a.description,a.icon_key,a.points_bonus,sa.earned_at FROM danoob.student_achievements sa JOIN danoob.achievement_catalog a ON a.id=sa.achievement_id WHERE sa.student_id=${studentId} ORDER BY sa.earned_at DESC`,
  sql`SELECT points_delta,reason_code,source_type,created_at FROM danoob.points_ledger WHERE student_id=${studentId} ORDER BY created_at DESC LIMIT 50`
 ]);
 return NextResponse.json({balance:balance[0]?.points??0,achievements,ledger});
}
