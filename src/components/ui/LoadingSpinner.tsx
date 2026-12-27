import { Loader2 } from 'lucide-react';

export function LoadingSpinner() {
  return (
    <div className="flex items-center justify-center w-full min-h-[300px] bg-background" role="status" aria-live="polite">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-accent-teal animate-spin" />
        <p className="text-sm text-slate-700">Loading…</p>
      </div>
    </div>
  );
}

interface SectionSkeletonProps {
  minHeightClass?: string;
  label?: string;
  tone?: 'light' | 'dark';
}

export function SectionSkeleton({
  minHeightClass = 'min-h-[320px]',
  label = 'Loading section',
  tone = 'light',
}: SectionSkeletonProps) {
  const isDark = tone === 'dark';
  return (
    <div
      className={`w-full ${minHeightClass} px-4 py-10 sm:px-6 ${isDark ? 'bg-[#102A43]' : 'bg-background'}`}
      role="status"
      aria-live="polite"
      aria-label={label}
    >
      <div className="mx-auto max-w-6xl space-y-4 animate-pulse" aria-hidden="true">
        <div className={`h-5 w-40 rounded-full ${isDark ? 'bg-white/15' : 'bg-slate-200/80'}`} />
        <div className={`h-8 w-2/3 max-w-md rounded-xl ${isDark ? 'bg-white/15' : 'bg-slate-200/80'}`} />
        <div className={`h-4 w-full max-w-xl rounded-lg ${isDark ? 'bg-white/10' : 'bg-slate-200/60'}`} />
        <div className="grid grid-cols-1 gap-4 pt-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className={`h-32 rounded-2xl ${isDark ? 'bg-white/10' : 'bg-slate-200/60'}`} />
          <div className={`h-32 rounded-2xl ${isDark ? 'bg-white/10' : 'bg-slate-200/60'}`} />
          <div className={`hidden h-32 rounded-2xl lg:block ${isDark ? 'bg-white/10' : 'bg-slate-200/60'}`} />
        </div>
      </div>
      <span className="sr-only">{label}…</span>
    </div>
  );
}
