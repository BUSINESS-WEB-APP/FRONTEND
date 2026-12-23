import { Link } from 'react-router-dom';
import { RefreshCw, ArrowRight } from 'lucide-react';
import { useStore } from '../context/StoreContext';

export default function ExchangePolicyNotice({ variant = 'compact', showLink = true, className = '' }) {
  const { settings } = useStore();
  const policy = settings?.exchangePolicy || {};
  const headline = policy.headline || '7-DAY SIZE EXCHANGE POLICY';
  const shortNotice =
    policy.shortNotice ||
    'We do not accept returns, but you can easily exchange your size within 7 days of delivery.';

  if (variant === 'banner') {
    return (
      <div className={`rounded-2xl bg-[#F4F4F5] border border-black/10 p-5 sm:p-7 ${className}`}>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-full bg-[#0E0E0E] text-white flex items-center justify-center shrink-0 mt-0.5">
              <RefreshCw className="w-4 h-4 text-[#E04B56]" />
            </div>
            <div>
              <p className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#8B0E18] font-bold">
                Store Guarantee
              </p>
              <p className="font-display text-sm sm:text-base font-extrabold uppercase tracking-tight text-[#0E0E0E] mt-0.5">
                {headline}
              </p>
              <p className="text-xs sm:text-sm text-[#3F3F46] mt-1 leading-relaxed">{shortNotice}</p>
            </div>
          </div>
          {showLink && (
            <Link
              to="/return-refund-policy"
              className="group inline-flex items-center justify-center gap-2 rounded-full border border-black/25 bg-white text-[#0E0E0E] px-5 py-2 text-[11px] font-mono font-semibold uppercase tracking-[0.14em] hover:bg-[#0E0E0E] hover:text-white hover:border-[#0E0E0E] transition-colors shrink-0"
            >
              <span>Read Exchange Policy</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`text-[13px] sm:text-sm ${className}`}>
      <div className="flex items-start gap-3">
        <RefreshCw className="w-4 h-4 text-[#8B0E18] shrink-0 mt-0.5" strokeWidth={2} />
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-[0.08em] text-[#0E0E0E]">
            {headline}
          </p>
          <p className="text-[#27272A] leading-relaxed">{shortNotice}</p>
          {showLink && (
            <Link
              to="/return-refund-policy"
              className="group inline-flex items-center gap-1 text-xs font-semibold text-[#0E0E0E] hover:text-[#8B0E18] transition-colors pt-0.5"
            >
              <span>View Exchange Terms</span>
              <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
