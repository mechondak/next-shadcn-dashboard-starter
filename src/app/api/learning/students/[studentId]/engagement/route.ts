import { neon } from '@neondatabase/serverless';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAdminSession } from '@/lib/auth/server';
export const dynamic='force-dynamic';
const schema=z.object({preferredFormats:z.record(z.string(),z.unknown()).default({}),interests:z.array(z.string().trim().min(1).max(60)).max(30).default([]),preferredSessionMinutes:z.number().int().min(5).max(90).nullable().optional(),motivationSignals:z.record(z.string(),z.unknown()).default({})});
export async function GET(_:Request,{params}:{params:Promise<{studentId:string}>}) {
 const session=await getAdminSession(); if(!session)return NextResponse.json({error:'دسترسی مجاز نیست.'},{status:403});
 const {studentId}=await params; if(!z.string().uuid().safeParse(studentId).success)return NextResponse.json({error:'شناسه نامعتبر است.'},{status:400});
 const sql=neon(process.env.DANOO_DATABASE_URL!);
 const rows=await sql`SELECT * FROM danoob.student_engagement_profiles WHERE student_id=${studentId}`;
 return NextResponse.json({profile:rows[0]??null});
}
export async function PUT(req:Request,{params}:{params:Promise<{studentId:string}>}) {
 const session=await getAdminSession(); if(!session)return NextResponse.json({error:'دسترسی مجاز نیست.'},{status:403});
 const {studentId}=await params; const parsed=schema.safeParse(await req.json().catch(()=>null));
 if(!z.string().uuid().safeParse(studentId).success||!parsed.success)return NextResponse.json({error:'اطلاعات پروفایل معتبر نیست.'},{status:400});
 const sql=neon(process.env.DANOO_DATABASE_URL!);
 const rows=await sql`INSERT INTO danoob.student_engagement_profiles(student_id,preferred_formats,interests,preferred_session_minutes,motivation_signals)
 VALUES(${studentId},${JSON.stringify(parsed.data.preferredFormats)}::jsonb,${parsed.data.interests},${parsed.data.preferredSessionMinutes??null},${JSON.stringify(parsed.data.motivationSignals)}::jsonb)
 ON CONFLICT(student_id) DO UPDATE SET preferred_formats=EXCLUDED.preferred_formats,interests=EXCLUDED.interests,preferred_session_minutes=EXCLUDED.preferred_session_minutes,motivation_signals=EXCLUDED.motivation_signals,updated_at=now()
 RETURNING *`;
 return NextResponse.json({success:true,profile:rows[0]});
}
