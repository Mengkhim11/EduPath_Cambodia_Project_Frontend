// Count overlapping requests, including retries, without coupling Axios to React.
export function trackRequests(client) {
  const listeners = new Set();
  let count = 0;
  function update(delta) {
    const wasBusy = count > 0;
    count = Math.max(0, count + delta);
    if (wasBusy !== (count > 0)) listeners.forEach(listener => listener());
  }

  client.interceptors.request.use(config => {
    update(1);
    return config;
  });
  client.interceptors.response.use(response => {
    update(-1);
    return response;
  }, error => {
    update(-1);
    return Promise.reject(error);
  });

  return {
    isBusy: () => count > 0,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
