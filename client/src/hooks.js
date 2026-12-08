import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';

/** Loads data from the API and tracks the loading and error states. */
export function useFetch(url) {
  const [state, setState] = useState({ url: null, data: null, error: null });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    let ignore = false; // a newer request makes this one's answer outdated
    api.get(url).then(
      (data) => !ignore && setState({ url, data, error: null }),
      (error) => !ignore && setState({ url, data: null, error }),
    );
    return () => {
      ignore = true;
    };
  }, [url, version]);

  const reload = useCallback(() => setVersion((v) => v + 1), []);
  const setData = useCallback((data) => setState((s) => ({ ...s, data })), []);

  return { ...state, loading: state.url !== url, reload, setData };
}
