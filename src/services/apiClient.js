import api, { getStoredAccessToken, setStoredAccessToken } from './api.js';

export { getStoredAccessToken, setStoredAccessToken };

export async function apiRequest(
  path,
  { method = 'GET', body, params, auth = false, credentials = false } = {}
) {
  const { data } = await api.request({
    url: path,
    method,
    data: body,
    params,
    // Axios reserves "auth" for Basic credentials, which override Bearer tokens.
    useAccessToken: auth,
    withCredentials: Boolean(auth || credentials),
  });
  return data;
}
