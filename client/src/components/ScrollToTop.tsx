import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';

export default function ScrollToTop() {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    if (hash) {
      const id = hash.slice(1);
      const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      const scrollToHash = () => {
        const target = document.getElementById(id);
        if (!target) return false;
        target.scrollIntoView({
          behavior: prefersReduced ? 'auto' : 'smooth',
          block: 'start',
        });
        return true;
      };

      if (scrollToHash()) return;

      // The target may mount one frame later during a route transition.
      const frame = requestAnimationFrame(() => {
        scrollToHash();
      });
      return () => cancelAnimationFrame(frame);
    }

    window.scrollTo(0, 0);
  }, [pathname, hash]);

  return null;
}
