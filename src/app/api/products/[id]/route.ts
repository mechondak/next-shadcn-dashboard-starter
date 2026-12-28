import { deleteProduct, getProductById, updateProduct } from '@/features/products/api/data';
import { getAdminSession } from '@/lib/auth/server';
import { NextRequest, NextResponse } from 'next/server';

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: NextRequest, { params }: Params) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  const data = await getProductById(Number(id));
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}

export async function PUT(request: NextRequest, { params }: Params) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  const data = await updateProduct(Number(id), await request.json());
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}

export async function DELETE(_request: NextRequest, { params }: Params) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { id } = await params;
  const data = await deleteProduct(Number(id));
  if (!data.success) return NextResponse.json(data, { status: 404 });
  return NextResponse.json(data);
}