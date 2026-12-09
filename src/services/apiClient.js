import api, { getStoredAccessToken, setStoredAccessToken } from './api';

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
    auth,
    withCredentials: Boolean(auth || credentials),
  });
  return data;
}
