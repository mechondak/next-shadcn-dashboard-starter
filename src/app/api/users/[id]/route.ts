import { deleteUser, updateUser } from '@/features/users/api/data';
import { auth } from '@/lib/auth/server';
import { NextRequest, NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

export async function PUT(request: NextRequest, { params }: Params) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const data = await updateUser(Number(id), await request.json());
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(request: NextRequest, { params }: Params) {
  const { data: session } = await auth.getSession();
  if (!session?.user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  const { id } = await params;
  const data = await deleteUser(Number(id));
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}