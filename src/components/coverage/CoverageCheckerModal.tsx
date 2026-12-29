import { MapPin } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { CoverageChecker } from './CoverageChecker';

interface CoverageCheckerModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  initialQuery?: string;
}

export function CoverageCheckerModal({
  open,
  onOpenChange,
  initialQuery = '',
}: CoverageCheckerModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-label="Service coverage and village checker"
        style={{ backgroundColor: 'var(--surface-white)' }}
        className="flex max-h-[calc(100dvh-1rem)] w-[calc(100vw-1rem)] max-w-3xl flex-col overflow-hidden p-0 sm:max-h-[calc(100dvh-2rem)] apple-squircle-modal rounded-[28px]"
      >
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-[#F8FAFC] px-5 py-4 sm:px-6 pr-14">
          <div>
            <div className="mb-1 inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-[#155E9A]">
              <MapPin className="h-3.5 w-3.5" />
              <span>Service Areas &amp; Home Collection</span>
            </div>
            <DialogTitle className="text-lg sm:text-xl font-black text-[#102A43]">
              Check Your City, Town, or Village
            </DialogTitle>
            <DialogDescription className="mt-1 text-xs text-slate-600">
              Search 185+ listed towns &amp; villages across Charkhi Dadri, Loharu, Mahendragarh, Narnaul &amp; Delhi NCR.
            </DialogDescription>
          </div>
        </header>

        <div className="min-h-0 flex-1 overflow-y-auto bg-white p-4 sm:p-6">
          <CoverageChecker
            key={open ? initialQuery : 'closed'}
            variant="light"
            embedded
            initialQuery={initialQuery}
            onActionNavigate={() => onOpenChange(false)}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
}
