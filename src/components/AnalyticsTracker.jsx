import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView } from '../utils/analytics';

export default function AnalyticsTracker() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (pathname.startsWith('/admin')) return;
    const timer = setTimeout(() => {
      trackPageView(`${pathname}${search}`, document.title);
    }, 60);
    return () => clearTimeout(timer);
  }, [pathname, search]);

  return null;
}
