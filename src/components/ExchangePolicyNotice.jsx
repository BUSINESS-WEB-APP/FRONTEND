import { Link } from 'react-router-dom';
import { RefreshCw, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ExchangePolicyNotice({ variant = 'compact', showLink = true, className = '' }) {
  const { settings } = useStore();
  const policy = settings?.exchangePolicy || {};
  const headline = policy.headline || '7-DAY SIZE EXCHANGE POLICY';
  const shortNotice =
    policy.shortNotice ||
    'Every piece is produced in limited batches. Returns are not accepted; complimentary size exchanges are available within 7 days of delivery.';

  if (variant === 'banner') {
    return (
      <div className={`bg-[#EFEFF1] border border-black/15 p-5 sm:p-6 ${className}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 bg-[#0E0E0E] text-white flex items-center justify-center shrink-0 mt-0.5">
              <RefreshCw className="w-4 h-4" />
            </div>
            <div>
              <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#0E0E0E]">
                {headline}
              </p>
              <p className="text-xs sm:text-sm text-black/75 mt-1 leading-relaxed">{shortNotice}</p>
            </div>
          </div>
          {showLink && (
            <Link
              to="/return-refund-policy"
              className="inline-flex items-center gap-1.5 text-xs font-mono font-semibold uppercase tracking-wider underline underline-offset-4 hover:text-black/60 shrink-0"
            >
              Read Exchange Policy <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`bg-[#F3F1EC] border border-black/15 p-3.5 text-xs ${className}`}>
      <div className="flex items-start gap-2.5">
        <RefreshCw className="w-4 h-4 text-[#0E0E0E] shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#0E0E0E]">
            {headline}
          </p>
          <p className="text-black/75 leading-relaxed">{shortNotice}</p>
          {showLink && (
            <Link
              to="/return-refund-policy"
              className="inline-block font-mono text-[11px] underline underline-offset-2 text-[#0E0E0E] hover:text-black/60 pt-0.5"
            >
              View Exchange Terms
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
