'use client';

import React, { useEffect, useState, useTransition } from 'react';
import { changeSubscriptionAction, fetchSubscriptionAction } from '@/app/admin/(dashboard)/actions';
import {
  AdminDrawer,
  DrawerAlert,
  DrawerLoading,
  inputClass,
  loadFailed,
  primaryButton,
  secondaryButton,
} from '@/components/admin/AdminDrawer';
import { ChangeReview, MIN_REASON_LENGTH, type ReviewItem } from '@/components/admin/ChangeReview';
import { formatWib, fromWibInput, toWibInput } from '@/lib/admin/dbValues';
import type { AdminSubscription, AdminSubscriptionChange, AdminSubscriptionPayment } from '@/lib/admin/types';
import { cn } from '@/lib/utils';

type Action = AdminSubscriptionChange['action'];
type History = AdminSubscription['history'][number];

const DAY_MS = 86_400_000;
const MAX_AMOUNT = 100_000_000;
const MAX_DAYS = 3650;
const EXTEND_PRESETS = [7, 30, 90, 365];
/** Tidak dijual lagi, jadi tidak ada di `plans`, tetapi pelanggan lama masih memakainya. */
const RETIRED_PLAN_TITLES: Record<string, string> = { alam_monthly: 'Hiqeo Alam Bulanan' };

const ACTION_LABELS: Record<Action, string> = {
  activate: 'Aktifkan atau ubah paket',
  extend: 'Perpanjang',
  revoke: 'Cabut',
};
const DONE_MESSAGES: Record<Action, string> = {
  activate: 'Langganan aktif.',
  extend: 'Masa aktif diperpanjang.',
  revoke: 'Langganan dicabut.',
};
const STATUS_LABELS: Record<History['status'], string> = {
  active: 'Aktif',
  expired: 'Berakhir',
  cancelled: 'Dicabut',
  grace: 'Masa tenggang',
  refunded: 'Dikembalikan',
};
const SOURCE_LABELS: Record<History['source'], string> = {
  manual_grant: 'Grant gratis',
  manual_payment: 'Pembayaran manual',
  play_billing: 'Google Play',
  midtrans: 'Midtrans',
};

const rupiah = (amount: number) => `Rp${amount.toLocaleString('id-ID')}`;
const dateFormat = new Intl.DateTimeFormat('id-ID', { timeZone: 'Asia/Jakarta', dateStyle: 'medium' });
const day = (iso: string) => dateFormat.format(new Date(iso));

const isOpen = (entry: History) =>
  !['cancelled', 'refunded'].includes(entry.status) &&
  (entry.expires_at === null || Date.parse(entry.expires_at) > Date.now());

const initialForm = () => ({
  planId: '',
  expiresAt: '',
  days: '30',
  paid: false,
  amount: '',
  paidAt: toWibInput(Date.now()),
  orderId: '',
  refund: false,
  confirm: '',
  reason: '',
});

export function SubscriptionDrawer({
  userId,
  onClose,
  onChanged,
}: {
  userId: string;
  onClose: () => void;
  onChanged: () => void;
}) {
  const [data, setData] = useState<AdminSubscription | null>(null);
  const [action, setAction] = useState<Action | null>(null);
  const [form, setForm] = useState(initialForm);
  const [touched, setTouched] = useState(false);
  const [change, setChange] = useState<{ request: AdminSubscriptionChange; items: ReviewItem[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);
  const [saving, startSaving] = useTransition();

  useEffect(() => {
    let current = true;
    void fetchSubscriptionAction(userId).then((result) => {
      if (!current) return;
      if (result.subscription) setData(result.subscription);
      else setError(loadFailed(result.message));
    });
    return () => {
      current = false;
    };
  }, [userId]);

  const patch = (values: Partial<ReturnType<typeof initialForm>>) => {
    setForm((prev) => ({ ...prev, ...values }));
    setTouched(true);
  };
  const planTitle = (id: string | null) =>
    !id || id === 'free'
      ? 'Gratis'
      : (data?.plans.find((plan) => plan.id === id)?.title ?? RETIRED_PLAN_TITLES[id] ?? id);
  const plan = data?.plans.find((p) => p.id === form.planId) ?? null;
  const profile = data?.profile;
  const handle = profile?.username ? `@${profile.username}` : userId;
  const confirmPhrase = `CABUT ${profile?.username ?? userId}`;

  const choose = (next: Action | null) => {
    setAction(next);
    setForm(initialForm());
    setTouched(false);
    setError(null);
    setDone(null);
  };

  const choosePlan = (id: string) => {
    const next = data?.plans.find((p) => p.id === id);
    patch({
      planId: id,
      expiresAt: next?.durationDays ? toWibInput(Date.now() + next.durationDays * DAY_MS) : '',
      amount: next?.priceIdr ? String(next.priceIdr) : '',
    });
  };

  const readPayment = (): { payment: AdminSubscriptionPayment | null; message?: string } => {
    if (!form.paid) return { payment: null };
    const amount = /^\d+$/.test(form.amount.trim()) ? Number(form.amount) : 0;
    if (amount < 1 || amount > MAX_AMOUNT) {
      return { payment: null, message: 'Isi nominal dengan angka tanpa titik atau koma, paling sedikit 1.' };
    }
    const paidAt = fromWibInput(form.paidAt);
    if (!paidAt || Date.parse(paidAt) > Date.now()) {
      return { payment: null, message: 'Waktu pembayaran harus diisi dan tidak boleh di masa depan.' };
    }
    return { payment: { amount_idr: amount, paid_at: paidAt, provider_order_id: form.orderId.trim() || null } };
  };

  const review = () => {
    if (!profile || !data || !action) return;
    const { payment, message } = readPayment();
    if (message && action !== 'revoke') {
      setError(message);
      return;
    }
    const status = profile.active ? 'Plus aktif' : 'Tidak aktif';
    const expiry = profile.plus_expires_at
      ? formatWib(profile.plus_expires_at)
      : profile.active
        ? 'Tanpa tanggal akhir'
        : 'Tidak ada';
    const transaction: ReviewItem = {
      label: 'Transaksi baru',
      before: 'Tidak ada',
      after: payment
        ? `${rupiah(payment.amount_idr)}, dibayar ${formatWib(payment.paid_at)}${
            payment.provider_order_id ? `, pesanan ${payment.provider_order_id}` : ''
          }`
        : 'Grant gratis, Rp0',
    };

    if (action === 'activate') {
      if (!plan) {
        setError('Pilih paketnya dulu.');
        return;
      }
      const expiresAt = plan.durationDays === null ? null : fromWibInput(form.expiresAt);
      if (plan.durationDays !== null && (!expiresAt || Date.parse(expiresAt) <= Date.now())) {
        setError('Tanggal berakhir harus di masa depan.');
        return;
      }
      setChange({
        request: { action, body: { plan_id: plan.id, expires_at: expiresAt, payment } },
        items: [
          { label: 'Status', before: status, after: 'Plus aktif' },
          { label: 'Paket', before: planTitle(profile.plus_plan_id), after: plan.title },
          {
            label: 'Mulai',
            before: profile.plus_started_at ? formatWib(profile.plus_started_at) : 'Tidak ada',
            after: 'Saat disimpan',
          },
          { label: 'Berakhir', before: expiry, after: expiresAt ? formatWib(expiresAt) : 'Tanpa tanggal akhir' },
          transaction,
        ],
      });
    } else if (action === 'extend') {
      const days = /^\d+$/.test(form.days.trim()) ? Number(form.days) : 0;
      if (days < 1 || days > MAX_DAYS) {
        setError(`Isi jumlah hari antara 1 dan ${MAX_DAYS}.`);
        return;
      }
      setChange({
        request: { action, body: { days, payment } },
        items: [
          { label: 'Status', before: status, after: 'Plus aktif' },
          { label: 'Berakhir', before: expiry, after: `${formatWib(extendedUntil(profile, days))} (+${days} hari)` },
          transaction,
        ],
      });
    } else {
      const refunded = data.history.filter((entry) => isOpen(entry) && entry.amount_idr > 0);
      setChange({
        request: { action, body: { refund: form.refund } },
        items: [
          { label: 'Status', before: status, after: 'Tidak aktif' },
          { label: 'Paket', before: planTitle(profile.plus_plan_id), after: 'Gratis' },
          { label: 'Berakhir', before: expiry, after: 'Saat disimpan' },
          ...(form.refund
            ? refunded.map((entry) => ({
                label: `Transaksi ${planTitle(entry.plan_id)}`,
                name: entry.id,
                before: rupiah(entry.amount_idr),
                after: 'Dikembalikan, tidak dihitung sebagai pendapatan',
              }))
            : []),
        ],
      });
    }
    setError(null);
  };

  const save = () =>
    startSaving(async () => {
      if (!change || !profile) return;
      setError(null);
      const result = await changeSubscriptionAction({
        userId,
        reason: form.reason,
        expected: {
          plan_id: profile.plus_plan_id,
          started_at: profile.plus_started_at,
          expires_at: profile.plus_expires_at,
        },
        ...change.request,
      });
      if (result.subscription) {
        setData(result.subscription);
        setChange(null);
        choose(null);
        setDone(DONE_MESSAGES[change.request.action]);
        onChanged();
        return;
      }
      setError(result.message ?? 'Gagal mengubah langganan.');
      if (result.code === 'SUBSCRIPTION_CHANGED') {
        const latest = await fetchSubscriptionAction(userId);
        if (latest.subscription) setData(latest.subscription);
        setChange(null);
      }
    });

  const refundable = data?.history.filter((entry) => isOpen(entry) && entry.amount_idr > 0) ?? [];
  const available: Record<Action, boolean> = {
    activate: true,
    extend: Boolean(profile?.plus_expires_at && profile.plus_plan_id && profile.plus_plan_id !== 'free'),
    revoke: Boolean(profile?.is_plus),
  };
  const extendDays = /^\d+$/.test(form.days.trim()) ? Number(form.days) : 0;

  let footer: React.ReactNode = null;
  if (change) {
    const ready =
      form.reason.trim().length >= MIN_REASON_LENGTH &&
      (change.request.action !== 'revoke' || form.confirm.trim() === confirmPhrase);
    footer = (
      <>
        <button type="button" onClick={() => setChange(null)} disabled={saving} className={secondaryButton}>
          Kembali mengubah
        </button>
        <button
          type="button"
          onClick={save}
          disabled={saving || !ready}
          className={cn(primaryButton, change.request.action === 'revoke' && 'bg-warning hover:bg-warning/90')}
        >
          {saving ? 'Menyimpan...' : change.request.action === 'revoke' ? 'Cabut langganan' : 'Simpan'}
        </button>
      </>
    );
  } else if (action) {
    footer = (
      <>
        <button type="button" onClick={() => choose(null)} className={secondaryButton}>
          Batal
        </button>
        <button type="button" onClick={review} className={primaryButton}>
          Tinjau
        </button>
      </>
    );
  }

  return (
    <AdminDrawer
      title={change ? 'Tinjau perubahan langganan' : 'Kelola langganan'}
      subtitle={handle}
      dirty={touched}
      busy={saving}
      onClose={onClose}
      footer={footer}
    >
      <div className="space-y-7">
        {error && <DrawerAlert>{error}</DrawerAlert>}
        {done && (
          <p role="status" className="rounded-xl bg-emeraldCheck/10 p-3.5 text-sm text-frost">
            {done} Perubahannya sudah berlaku di server.
          </p>
        )}
        {!data && !error && <DrawerLoading>Memuat langganan...</DrawerLoading>}

        {change && (
          <>
            <ChangeReview
              items={change.items}
              reason={form.reason}
              onReason={(reason) => patch({ reason })}
              reasonPlaceholder="Misalnya: transfer BCA sudah diterima"
            />
            {change.request.action === 'revoke' && (
              <Field label="Ketik kalimat ini untuk melanjutkan" htmlFor="revoke-confirm">
                <p className="text-sm font-mono text-warningText break-all select-all">{confirmPhrase}</p>
                <input
                  id="revoke-confirm"
                  type="text"
                  value={form.confirm}
                  onChange={(event) => patch({ confirm: event.target.value })}
                  autoComplete="off"
                  spellCheck={false}
                  className={cn(inputClass, 'font-mono')}
                />
              </Field>
            )}
          </>
        )}

        {data && profile && !change && (
          <>
            <div>
              <p className="text-2xl font-extrabold text-frost">
                {profile.active ? planTitle(profile.plus_plan_id) : 'Tidak berlangganan'}
              </p>
              <p className="mt-1 text-sm text-slateMuted">
                {profile.full_name ? `${profile.full_name}. ` : ''}
                {profile.active
                  ? profile.plus_expires_at
                    ? `Aktif sampai ${formatWib(profile.plus_expires_at)}.`
                    : 'Aktif tanpa tanggal akhir.'
                  : profile.plus_expires_at
                    ? `Berakhir ${formatWib(profile.plus_expires_at)}.`
                    : 'Belum pernah Plus.'}
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              {(Object.keys(ACTION_LABELS) as Action[])
                .filter((key) => available[key])
                .map((key) => (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={action === key}
                    onClick={() => choose(key)}
                    className={cn(
                      secondaryButton,
                      key === 'revoke' && 'text-warningText',
                      action === key && 'border-alabaster bg-alabaster/10',
                    )}
                  >
                    {ACTION_LABELS[key]}
                  </button>
                ))}
            </div>

            {action && (
              <form
                noValidate
                onSubmit={(event) => {
                  event.preventDefault();
                  review();
                }}
                className="space-y-5"
              >
                {action === 'activate' && (
                  <>
                    <Field label="Paket" htmlFor="sub-plan">
                      <select
                        id="sub-plan"
                        value={form.planId}
                        onChange={(event) => choosePlan(event.target.value)}
                        className={inputClass}
                      >
                        <option value="">Pilih paket</option>
                        {data.plans.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.title}
                            {p.priceIdr !== null && `, ${rupiah(p.priceIdr)}`}
                          </option>
                        ))}
                      </select>
                      {form.planId === 'student_alam' && !profile.student_verified_at && (
                        <p className="text-sm text-warningText">
                          Akun ini belum terverifikasi sebagai pelajar atau mahasiswa.
                        </p>
                      )}
                    </Field>
                    {plan && plan.durationDays !== null && (
                      <Field label="Berakhir (WIB)" htmlFor="sub-expires">
                        <input
                          id="sub-expires"
                          type="datetime-local"
                          step={1}
                          value={form.expiresAt}
                          onChange={(event) => patch({ expiresAt: event.target.value })}
                          className={inputClass}
                        />
                      </Field>
                    )}
                    {profile.active && (
                      <p className="text-sm text-slateMuted">
                        Paket baru mulai saat disimpan. Sisa masa aktif paket sekarang tidak ikut terbawa.
                      </p>
                    )}
                  </>
                )}

                {action === 'extend' && (
                  <Field label="Tambah berapa hari?" htmlFor="sub-days">
                    <div className="flex flex-wrap gap-2">
                      <input
                        id="sub-days"
                        type="text"
                        inputMode="numeric"
                        value={form.days}
                        onChange={(event) => patch({ days: event.target.value })}
                        className={cn(inputClass, 'w-24 tabular-nums')}
                      />
                      {EXTEND_PRESETS.map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          aria-pressed={form.days === String(preset)}
                          onClick={() => patch({ days: String(preset) })}
                          className={cn(
                            secondaryButton,
                            form.days === String(preset) && 'border-alabaster bg-alabaster/10',
                          )}
                        >
                          {preset} hari
                        </button>
                      ))}
                    </div>
                    {extendDays >= 1 && extendDays <= MAX_DAYS && (
                      <p className="text-sm text-slateMuted">
                        Aktif sampai {formatWib(extendedUntil(profile, extendDays))}.
                      </p>
                    )}
                  </Field>
                )}

                {action !== 'revoke' && <PaymentFields form={form} patch={patch} />}

                {action === 'revoke' && (
                  <>
                    <p className="text-sm text-frost">
                      Akses Plus berakhir saat disimpan, termasuk sisa masa aktifnya.
                    </p>
                    {refundable.length > 0 && (
                      <label className="flex items-start gap-3 text-sm text-frost cursor-pointer">
                        <input
                          type="checkbox"
                          checked={form.refund}
                          onChange={(event) => patch({ refund: event.target.checked })}
                          className="mt-0.5 w-5 h-5 shrink-0 accent-alabaster"
                        />
                        <span>
                          Tandai pembayaran yang masih berjalan sebagai dikembalikan (
                          {rupiah(refundable.reduce((sum, entry) => sum + entry.amount_idr, 0))})
                          <span className="block text-slateMuted">
                            Ini hanya catatan. Kirim uangnya sendiri lewat bank atau penyedia pembayaran.
                          </span>
                        </span>
                      </label>
                    )}
                  </>
                )}
                <button type="submit" hidden />
              </form>
            )}

            <section>
              <h3 className="text-sm font-bold text-frost">Riwayat</h3>
              {data.history.length === 0 ? (
                <p className="mt-2 text-sm text-slateMuted">
                  {profile.active
                    ? 'Belum ada catatan. Status Plus akun ini diberikan sebelum riwayat dicatat.'
                    : 'Belum ada transaksi atau grant.'}
                </p>
              ) : (
                <ul className="mt-2 divide-y divide-white/10 text-sm">
                  {data.history.map((entry) => (
                    <li key={entry.id} className="flex items-start justify-between gap-4 py-3">
                      <div className="min-w-0">
                        <p className="font-semibold text-frost">{entry.plan_title ?? planTitle(entry.plan_id)}</p>
                        <p className="text-slateMuted">
                          {day(entry.started_at)} sampai{' '}
                          {entry.expires_at ? day(entry.expires_at) : 'tanpa tanggal akhir'}
                        </p>
                        <p className="text-xs text-slateMuted break-all">
                          {SOURCE_LABELS[entry.source]}
                          {entry.provider_order_id && `, pesanan ${entry.provider_order_id}`}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="tabular-nums text-frost">{rupiah(entry.amount_idr)}</p>
                        <p className="text-xs text-slateMuted">
                          {entry.status === 'active' && !isOpen(entry) ? 'Berakhir' : STATUS_LABELS[entry.status]}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </AdminDrawer>
  );
}

/** Sama dengan aturan server: ditambah dari tanggal berakhir, atau dari sekarang bila sudah lewat. */
function extendedUntil(profile: AdminSubscription['profile'], days: number): number {
  return Math.max(Date.now(), Date.parse(profile.plus_expires_at ?? '') || 0) + days * DAY_MS;
}

function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="block text-sm font-semibold text-frost">
        {label}
      </label>
      {children}
    </div>
  );
}

function PaymentFields({
  form,
  patch,
}: {
  form: ReturnType<typeof initialForm>;
  patch: (values: Partial<ReturnType<typeof initialForm>>) => void;
}) {
  return (
    <>
      <fieldset className="space-y-2">
        <legend className="text-sm font-semibold text-frost">Pembayaran</legend>
        {[
          { paid: false, label: 'Gratis', hint: 'Dicatat Rp0 dan tidak menambah pendapatan.' },
          { paid: true, label: 'Sudah dibayar', hint: 'Dicatat sebagai pembayaran manual dan masuk pendapatan.' },
        ].map((option) => (
          <label key={option.label} className="flex min-h-[44px] items-center gap-3 text-sm text-frost cursor-pointer">
            <input
              type="radio"
              name="sub-paid"
              checked={form.paid === option.paid}
              onChange={() => patch({ paid: option.paid })}
              className="w-5 h-5 shrink-0 accent-alabaster"
            />
            <span>
              {option.label}
              <span className="block text-xs text-slateMuted">{option.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>
      {form.paid && (
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label="Nominal (Rp)" htmlFor="sub-amount">
            <input
              id="sub-amount"
              type="text"
              inputMode="numeric"
              value={form.amount}
              onChange={(event) => patch({ amount: event.target.value })}
              className={cn(inputClass, 'tabular-nums')}
            />
          </Field>
          <Field label="Dibayar pada (WIB)" htmlFor="sub-paid-at">
            <input
              id="sub-paid-at"
              type="datetime-local"
              step={1}
              value={form.paidAt}
              onChange={(event) => patch({ paidAt: event.target.value })}
              className={inputClass}
            />
          </Field>
          <Field label="Nomor pesanan (opsional)" htmlFor="sub-order">
            <input
              id="sub-order"
              type="text"
              maxLength={120}
              value={form.orderId}
              onChange={(event) => patch({ orderId: event.target.value })}
              autoComplete="off"
              className={inputClass}
            />
          </Field>
        </div>
      )}
    </>
  );
}
