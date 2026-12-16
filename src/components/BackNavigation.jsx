import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';

function normalizePath(path) {
  if (!path || path === '/') return '/';
  return path.replace(/\/+$/, '') || '/';
}

export default function BackNavigation({
  fallbackTo = '/',
  excludePaths = [],
  className = '',
  label = 'Back',
}) {
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const currentPath = normalizePath(pathname);
  const shouldHide = excludePaths.some((p) => normalizePath(p) === currentPath);

  if (shouldHide) {
    return null;
  }

  const handleBack = () => {
    const idx = window.history.state?.idx;
    if (typeof idx === 'number' ? idx > 0 : window.history.length > 1) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  };

  return (
    <div className={className}>
      <button
        type="button"
        onClick={handleBack}
        aria-label="Go back to previous page"
        className="inline-flex items-center gap-1.5 rounded-full border border-black/15 bg-white px-3.5 py-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#0E0E0E] hover:border-[#0E0E0E] hover:bg-[#0E0E0E] hover:text-white transition-colors cursor-pointer shadow-xs"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        <span>{label}</span>
      </button>
    </div>
  );
}
