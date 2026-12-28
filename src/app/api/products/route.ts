import { createProduct, getProducts } from '@/features/products/api/data';
import { getAdminSession } from '@/lib/auth/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  const { searchParams } = request.nextUrl;
  const page = Number(searchParams.get('page') ?? 1);
  const limit = Number(searchParams.get('limit') ?? 10);
  const categories = searchParams.get('categories') ?? undefined;
  const search = searchParams.get('search') ?? undefined;
  const sort = searchParams.get('sort') ?? undefined;
  return NextResponse.json(await getProducts({ page, limit, categories, search, sort }));
}

export async function POST(request: NextRequest) {
  if (!await getAdminSession()) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  return NextResponse.json(await createProduct(await request.json()), { status: 201 });
}