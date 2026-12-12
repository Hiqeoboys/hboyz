import { NextResponse } from 'next/server';
import { AdminAuthError, requireAdminUser } from '@/lib/admin/auth';
import { serverApiFetch } from '@/lib/api/server';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    await requireAdminUser(['admin']);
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

    return NextResponse.json({
      signedUrl,
      expiresIn: res.data?.expiresIn ?? 300,
    });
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
