import { NextResponse } from 'next/server';
import { AdminAuthError, requireAdminUser } from '@/lib/admin/auth';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { supabase } = await requireAdminUser();
    const { id } = await context.params;

    if (!UUID_REGEX.test(id)) {
      return NextResponse.json({ error: 'ID verifikasi tidak valid.' }, { status: 400 });
    }

    const { data: row, error: fetchError } = await supabase
      .from('student_verifications')
      .select('id, document_bucket, document_path')
      .eq('id', id)
      .maybeSingle();

    if (fetchError || !row) {
      return NextResponse.json(
        { error: 'Pengajuan verifikasi tidak ditemukan.' },
        { status: 404 }
      );
    }

    const rawPath = String(row.document_path ?? '').trim();
    if (!rawPath) {
      return NextResponse.json(
        { error: 'Dokumen belum terlampir.' },
        { status: 404 }
      );
    }

    if (rawPath.startsWith('https://')) {
      return NextResponse.json({ signedUrl: rawPath, expiresIn: 300 });
    }

    const bucket = String(row.document_bucket ?? 'student-verifications').trim();
    const cleanPath = rawPath.replace(/^\/+/, '');
    const { data: signed, error: signError } = await supabase.storage
      .from(bucket)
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
