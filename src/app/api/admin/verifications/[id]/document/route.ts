import { NextResponse } from 'next/server';
import { AdminAuthError, requireAdminUser } from '@/lib/admin/auth';
import { verifyStrictOriginHeaders } from '@/lib/api/security';
import { serverApiFetch } from '@/lib/api/server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    const originCheck = verifyStrictOriginHeaders(request.headers, request.url, {
      allowMissingOriginOnSafeMethod: false,
      method: 'GET',
    });
    if (!originCheck.ok) {
      return NextResponse.json({ error: originCheck.reason }, { status: 403 });
    }

    await requireAdminUser(['admin'], { verifyOrigin: false });
    const { id } = await context.params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'ID verifikasi tidak valid.' }, { status: 400 });
    }

    const res = await serverApiFetch<{
      url?: string;
      signedUrl?: string;
      expiresIn?: number;
      purged?: boolean;
      message?: string;
    }>(`/v1/admin/verifications/${id}/document`);

    if (!res.ok) {
      return NextResponse.json(
        {
          error: res.data?.message || res.errorMessage || 'Dokumen tidak ditemukan.',
          ...(res.data?.purged ? { purged: true } : {}),
        },
        { status: res.status || 404 },
      );
    }

    const signedUrl = res.data?.signedUrl || res.data?.url;
    if (!signedUrl) {
      return NextResponse.json(
        { error: 'Gagal membuat signed URL dokumen KTM.' },
        { status: 500 },
      );
    }

    const response = NextResponse.json({
      signedUrl,
      expiresIn: Math.min(300, Math.max(60, res.data?.expiresIn ?? 180)),
    });
    response.headers.set('Cache-Control', 'no-store');
    return response;
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json(
      { error: 'Terjadi kesalahan internal saat memuat dokumen.' },
      { status: 500 },
    );
  }
}
