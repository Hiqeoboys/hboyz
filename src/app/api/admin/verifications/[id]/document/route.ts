import { NextResponse } from 'next/server';
import { AdminAuthError, requireAdminUser } from '@/lib/admin/auth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SAFE_OBJECT_PATH_REGEX = /^[0-9a-f-]{36}\/[a-zA-Z0-9._-]+$/i;
const STUDENT_VERIFICATIONS_BUCKET = 'student-verifications';

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase } = await requireAdminUser(['admin']);
    const { id } = await context.params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'ID verifikasi tidak valid.' }, { status: 400 });
    }

    const { data: row, error: fetchError } = await supabase
      .from('student_verifications')
      .select('id, user_id, document_bucket, document_path')
      .eq('id', id)
      .maybeSingle();

    if (fetchError || !row) {
      return NextResponse.json(
        { error: 'Pengajuan verifikasi tidak ditemukan.' },
        { status: 404 }
      );
    }

    const rawPath = String(row.document_path ?? '').trim();
    if (!rawPath || rawPath === '__purged__') {
      return NextResponse.json(
        {
          error: 'Dokumen telah dihapus otomatis demi privasi setelah verifikasi.',
          purged: true,
        },
        { status: 404 }
      );
    }

    const cleanPath = rawPath.replace(/^\/+/, '');
    const ownerPrefix = `${String(row.user_id ?? '').trim().toLowerCase()}/`;
    if (
      cleanPath.includes('..') ||
      !SAFE_OBJECT_PATH_REGEX.test(cleanPath) ||
      !cleanPath.toLowerCase().startsWith(ownerPrefix)
    ) {
      return NextResponse.json(
        { error: 'Lokasi dokumen verifikasi tidak valid.' },
        { status: 400 }
      );
    }

    const { data: signed, error: signError } = await supabase.storage
      .from(STUDENT_VERIFICATIONS_BUCKET)
      .createSignedUrl(cleanPath, 300);

    if (signError || !signed?.signedUrl) {
      return NextResponse.json(
        { error: 'Gagal membuat signed URL dokumen KTM.' },
        { status: 500 }
      );
    }

    return NextResponse.json({ signedUrl: signed.signedUrl, expiresIn: 300 });
  } catch (error) {
    if (error instanceof AdminAuthError) {
      return NextResponse.json({ error: error.message }, { status: error.statusCode });
    }
    return NextResponse.json(
      { error: 'Terjadi kesalahan internal saat memuat dokumen.' },
      { status: 500 }
    );
  }
}
