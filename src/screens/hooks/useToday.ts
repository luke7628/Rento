import { useEffect, useState } from 'react';
import { todayIn } from '../../domain';

export function useToday(): string {
  const [today, setToday] = useState(() => todayIn());
  useEffect(() => {
    const update = () => setToday(todayIn());
    const id = window.setInterval(update, 60_000);
    document.addEventListener('visibilitychange', update);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);
  return today;
}
