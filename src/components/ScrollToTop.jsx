import { useEffect, useLayoutEffect, useRef } from 'react';
import { useLocation, useNavigationType } from 'react-router-dom';

const scrollPositions = new Map();

function scrollToCoordinates(y = 0) {
  window.scrollTo({ top: y, left: 0, behavior: 'instant' });
  if (y === 0) {
    document.documentElement.scrollTop = 0;
    document.body.scrollTop = 0;
  }
}

export default function ScrollToTop() {
  const location = useLocation();
  const navigationType = useNavigationType();
  const activeKeyRef = useRef(location.key);
  const suppressScrollSaveRef = useRef(false);

  // Disable browser's automatic restoration so lazy-loaded pages don't lose scroll state
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      const prev = window.history.scrollRestoration;
      window.history.scrollRestoration = 'manual';
      return () => {
        window.history.scrollRestoration = prev;
      };
    }
  }, []);

  // Snapshot scroll position before internal link navigation shrinks/swaps lazy routes
  useEffect(() => {
    let releaseTimer = null;
    const handleLinkCapture = (e) => {
      const anchor = e.target?.closest?.('a[href]');
      if (!anchor) return;
      const href = anchor.getAttribute('href') || '';
      if (href.startsWith('/') && !anchor.hasAttribute('download') && anchor.target !== '_blank') {
        scrollPositions.set(activeKeyRef.current, window.scrollY);
        suppressScrollSaveRef.current = true;
        if (releaseTimer) clearTimeout(releaseTimer);
        releaseTimer = setTimeout(() => {
          suppressScrollSaveRef.current = false;
        }, 250);
      }
    };
    document.addEventListener('click', handleLinkCapture, true);
    return () => {
      if (releaseTimer) clearTimeout(releaseTimer);
      document.removeEventListener('click', handleLinkCapture, true);
    };
  }, []);

  // Keep scroll position updated while user scrolls the active route
  useEffect(() => {
    activeKeyRef.current = location.key;
    const currentKey = location.key;
    const handleScroll = () => {
      if (!suppressScrollSaveRef.current && activeKeyRef.current === currentKey) {
        scrollPositions.set(currentKey, window.scrollY);
      }
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', handleScroll);
    };
  }, [location.key]);

  useLayoutEffect(() => {
    if (location.hash) {
      const id = location.hash.slice(1);
      const target = document.getElementById(id);
      if (target) {
        target.scrollIntoView({ behavior: 'auto' });
        suppressScrollSaveRef.current = false;
        return;
      }
    }

    if (navigationType === 'POP') {
      const savedY = scrollPositions.get(location.key) ?? 0;
      if (savedY <= 0) {
        scrollToCoordinates(0);
        suppressScrollSaveRef.current = false;
        return;
      }

      suppressScrollSaveRef.current = true;
      scrollToCoordinates(savedY);

      let settled = false;
      const tryRestore = () => {
        if (settled) return;
        scrollToCoordinates(savedY);
        if (document.documentElement.scrollHeight >= savedY + window.innerHeight * 0.5) {
          if (Math.abs(window.scrollY - savedY) <= 4) {
            settled = true;
            suppressScrollSaveRef.current = false;
          }
        }
      };

      const raf = requestAnimationFrame(tryRestore);
      const resizeObserver = new ResizeObserver(tryRestore);
      resizeObserver.observe(document.body);
      const timeout = setTimeout(() => {
        tryRestore();
        settled = true;
        suppressScrollSaveRef.current = false;
        resizeObserver.disconnect();
      }, 900);

      return () => {
        settled = true;
        suppressScrollSaveRef.current = false;
        cancelAnimationFrame(raf);
        resizeObserver.disconnect();
        clearTimeout(timeout);
      };
    }

    // PUSH / REPLACE navigation: always start cleanly at the top
    suppressScrollSaveRef.current = true;
    scrollToCoordinates(0);
    const raf = requestAnimationFrame(() => {
      scrollToCoordinates(0);
      suppressScrollSaveRef.current = false;
    });
    return () => {
      suppressScrollSaveRef.current = false;
      cancelAnimationFrame(raf);
    };
  }, [location.pathname, location.search, location.hash, location.key, navigationType]);

  return null;
}
