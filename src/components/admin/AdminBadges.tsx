import {
  isGuideNeedsCompletion,
  type ErrorLogLevel,
  type ErrorLogSource,
  type ReportCategory,
  type ReportStatus,
  type SecurityEventStatus,
  type SecuritySeverity,
  type SosStatus,
  type TrailStatus,
  type VerificationMethod,
  type VerificationStatus,
} from '@/lib/admin/types';
import { cn } from '@/lib/utils';

export function ReportStatusBadge({ status }: { status: ReportStatus | string }) {
  const styles: Record<string, string> = {
    open: 'bg-warning/15 text-warningText border-warning/35',
    in_review: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35',
    resolved: 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35',
    dismissed: 'bg-white/5 text-slateMuted border-white/15',
  };
  const labels: Record<string, string> = {
    open: 'Open',
    in_review: 'In Review',
    resolved: 'Resolved',
    dismissed: 'Dismissed',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.08em]',
        styles[status] ?? 'bg-white/5 text-slateMuted border-white/15'
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function ReportCategoryBadge({ category }: { category: ReportCategory | string }) {
  const styles: Record<string, string> = {
    account: 'bg-alabaster/10 text-alabaster border-alabaster/25',
    chat: 'bg-zoneFlat/10 text-zoneFlat border-zoneFlat/25',
    bug: 'bg-zoneClimb/10 text-zoneClimb border-zoneClimb/25',
  };
  const labels: Record<string, string> = {
    account: 'Account',
    chat: 'Chat',
    bug: 'Bug',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-mono uppercase tracking-[0.06em]',
        styles[category] ?? 'bg-white/5 text-slateMuted border-white/15'
      )}
    >
      {labels[category] ?? category}
    </span>
  );
}

export function VerificationStatusBadge({ status }: { status: VerificationStatus | string }) {
  const styles: Record<string, string> = {
    pending: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35',
    approved: 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35',
    rejected: 'bg-warning/15 text-warningText border-warning/35',
  };
  const labels: Record<string, string> = {
    pending: 'Pending',
    approved: 'Approved',
    rejected: 'Rejected',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.08em]',
        styles[status] ?? 'bg-white/5 text-slateMuted border-white/15'
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function VerificationMethodBadge({
  method,
}: {
  method?: VerificationMethod | string | null;
}) {
  const isAcademicEmail = method === 'academic_email';
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono tracking-[0.02em]',
        isAcademicEmail
          ? 'bg-alabaster/15 text-alabaster border-alabaster/35'
          : 'bg-white/5 text-frost/80 border-white/15'
      )}
    >
      {isAcademicEmail ? 'Email Akademik · otomatis' : 'Upload KTM'}
    </span>
  );
}

export function SosStatusBadge({ status }: { status: SosStatus | string }) {
  const styles: Record<string, string> = {
    active: 'bg-warning/20 text-warningText border-warning/45',
    cancelled: 'bg-white/5 text-slateMuted border-white/15',
    resolved: 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35',
  };
  const labels: Record<string, string> = {
    active: 'Active',
    cancelled: 'Cancelled',
    resolved: 'Resolved',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.08em]',
        styles[status] ?? 'bg-white/5 text-slateMuted border-white/15'
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function DeliveryStatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    delivered: 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35',
    sent: 'bg-alabaster/15 text-alabaster border-alabaster/30',
    dispatched: 'bg-alabaster/15 text-alabaster border-alabaster/30',
    queued: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35',
    pending: 'bg-white/5 text-slateMuted border-white/15',
    failed: 'bg-warning/15 text-warningText border-warning/35',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-mono uppercase tracking-[0.06em]',
        styles[status] ?? 'bg-white/5 text-slateMuted border-white/15'
      )}
    >
      {status}
    </span>
  );
}

export function TrailStatusBadge({ status }: { status: TrailStatus | string }) {
  const styles: Record<string, string> = {
    open: 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35',
    restricted: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35',
    closed: 'bg-warning/15 text-warningText border-warning/35',
  };
  const labels: Record<string, string> = {
    open: 'Buka',
    restricted: 'Terbatas',
    closed: 'Tutup',
  };

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.08em]',
        styles[status] ?? 'bg-white/5 text-slateMuted border-white/15'
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function GuideCompletionBadge({
  verifiedAt,
  htmEstimate,
}: {
  verifiedAt: string | null | undefined;
  htmEstimate: string | null | undefined;
}) {
  const needsCompletion = isGuideNeedsCompletion({
    verified_at: verifiedAt ?? null,
    htm_estimate: htmEstimate ?? null,
  });

  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.08em]',
        needsCompletion
          ? 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35'
          : 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35'
      )}
    >
      {needsCompletion ? 'Perlu Dilengkapi' : 'Terverifikasi'}
    </span>
  );
}

export function SecuritySeverityBadge({ severity }: { severity: SecuritySeverity | string }) {
  const styles: Record<string, string> = {
    critical: 'bg-warning/20 text-warningText border-warning/45',
    high: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/40',
    medium: 'bg-alabaster/15 text-alabaster border-alabaster/35',
    low: 'bg-white/5 text-slateMuted border-white/15',
  };
  const labels: Record<string, string> = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.06em]',
        styles[severity] ?? 'bg-white/5 text-slateMuted border-white/15',
      )}
    >
      {labels[severity] ?? severity}
    </span>
  );
}

export function SecurityStatusBadge({ status }: { status: SecurityEventStatus | string }) {
  const styles: Record<string, string> = {
    open: 'bg-warning/15 text-warningText border-warning/35',
    acknowledged: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35',
    mitigated: 'bg-emeraldCheck/15 text-emeraldCheck border-emeraldCheck/35',
    false_positive: 'bg-white/5 text-slateMuted border-white/15',
  };
  const labels: Record<string, string> = {
    open: 'Terbuka',
    acknowledged: 'Dipantau',
    mitigated: 'Ditangani',
    false_positive: 'False Positive',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2.5 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.05em]',
        styles[status] ?? 'bg-white/5 text-slateMuted border-white/15',
      )}
    >
      {labels[status] ?? status}
    </span>
  );
}

export function ErrorLevelBadge({ level }: { level: ErrorLogLevel | string }) {
  const styles: Record<string, string> = {
    fatal: 'bg-warning/20 text-warningText border-warning/45',
    error: 'bg-zoneClimb/15 text-zoneClimb border-zoneClimb/35',
    warn: 'bg-white/5 text-slateMuted border-white/20',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded-md border text-[11px] font-mono uppercase tracking-[0.06em]',
        styles[level] ?? 'bg-white/5 text-slateMuted border-white/15',
      )}
    >
      {level}
    </span>
  );
}

export function ErrorSourceBadge({ source }: { source: ErrorLogSource | string }) {
  const styles: Record<string, string> = {
    backend: 'bg-alabaster/12 text-alabaster border-alabaster/30',
    flutter: 'bg-zoneFlat/12 text-zoneFlat border-zoneFlat/30',
    web: 'bg-emeraldCheck/12 text-emeraldCheck border-emeraldCheck/30',
  };
  return (
    <span
      className={cn(
        'inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-mono uppercase tracking-[0.05em]',
        styles[source] ?? 'bg-white/5 text-slateMuted border-white/15',
      )}
    >
      {source}
    </span>
  );
}
