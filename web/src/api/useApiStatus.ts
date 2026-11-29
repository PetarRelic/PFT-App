import { useEffect, useState } from 'react';
import type { ApiStatus } from './health';

export type ApiStatusView = ApiStatus | 'CHECKING';

/** SKL-10: CHECKING until the health call settles, then its result. */
export function useApiStatus(loadApiStatus: () => Promise<ApiStatus>): ApiStatusView {
  const [status, setStatus] = useState<ApiStatusView>('CHECKING');

  useEffect(() => {
    let active = true;
    void loadApiStatus().then((result) => {
      if (active) {
        setStatus(result);
      }
    });
    return () => {
      active = false;
    };
  }, [loadApiStatus]);

  return status;
}
