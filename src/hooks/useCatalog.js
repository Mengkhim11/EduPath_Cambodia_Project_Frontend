import { useEffect, useState } from 'react';

export function useCatalog(load, enabled = true) {
  const [request, setRequest] = useState(0);
  const [result, setResult] = useState(null);
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    load().then(items => {
      if (active) setResult({ request, load, items, error: '' });
    }, error => {
      if (active) setResult({ request, load, items: [], error: error.message });
    });
    return () => { active = false; };
  }, [load, enabled, request]);
  const current = enabled && result?.request === request && result.load === load ? result : null;
  return { items: current?.items || [], error: current?.error || '', loading: enabled && !current,
    retry: () => setRequest(value => value + 1) };
}
