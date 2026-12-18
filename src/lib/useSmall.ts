import { useEffect, useState } from 'preact/hooks';

// True below the given width: the demos' SVGs scale their text up there so it stays readable.
export function useSmall(px = 640) {
  const [small, setSmall] = useState(false);
  useEffect(() => {
    const q = window.matchMedia(`(max-width: ${px}px)`);
    const on = () => setSmall(q.matches);
    on(); q.addEventListener('change', on);
    return () => q.removeEventListener('change', on);
  }, [px]);
  return small;
}
