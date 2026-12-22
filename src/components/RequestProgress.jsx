import React, { useEffect, useState, useSyncExternalStore } from 'react';
import { requestActivity } from '../services/api';

export function RequestProgress() {
  const busy = useSyncExternalStore(requestActivity.subscribe, requestActivity.isBusy, () => false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    // Ignore very short requests and bridge the gaps between paginated requests.
    const timer = setTimeout(() => setVisible(busy), busy ? 180 : 100);
    return () => clearTimeout(timer);
  }, [busy]);

  return visible ? <div aria-hidden="true" className="edupath-track pointer-events-none fixed inset-x-0 top-0 z-[100]" /> : null;
}
