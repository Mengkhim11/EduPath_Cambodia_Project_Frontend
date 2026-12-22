import api from './api';

const GOOGLE_GSI_SCRIPT_SRC = 'https://accounts.google.com/gsi/client?hl=en';
let gsiScriptPromise = null;

async function apiPost(path, body, { includeCredentials = false } = {}) {
  const { data } = await api.post(path, body, {
    withCredentials: includeCredentials,
    useAccessToken: false,
  });
  return data;
}

export function loginWithEmail({ email, password }) {
  return apiPost('/auth/login', { email, password }, { includeCredentials: true });
}

export function registerWithEmail({ name, email, phone, password }) {
  return apiPost('/auth/register', { name, email, phone, password });
}

export function requestPasswordReset({ email }) {
  return apiPost('/auth/forgot-password', { email });
}

export function resetPassword({ token, newPassword, confirmPassword }) {
  const normalizedToken = typeof token === 'string' ? token.trim() : '';
  if (!normalizedToken) {
    return Promise.reject(new Error('Reset token is missing from the link.'));
  }
  return apiPost('/auth/reset-password', {
    token: normalizedToken,
    newPassword,
    confirmPassword,
  });
}

const verifyEmailRequestCache = new Map();

export function verifyEmailToken(token, { force = false } = {}) {
  const normalizedToken = typeof token === 'string' ? token.trim() : '';
  if (!normalizedToken) {
    return Promise.reject(new Error('Verification token is missing from the link.'));
  }

  if (!force && verifyEmailRequestCache.has(normalizedToken)) {
    return verifyEmailRequestCache.get(normalizedToken);
  }

  const requestPromise = apiPost('/auth/verify-email', { token: normalizedToken }).catch(
    (error) => {
      if (error?.isNetworkError || (error?.status && error.status >= 500)) {
        verifyEmailRequestCache.delete(normalizedToken);
      }
      throw error;
    }
  );

  verifyEmailRequestCache.set(normalizedToken, requestPromise);
  return requestPromise;
}

export function loginWithGoogle({ credential }) {
  return apiPost('/auth/google', { credential }, { includeCredentials: true });
}

export async function logoutSession() {
  try {
    await apiPost('/auth/logout', undefined, { includeCredentials: true });
  } catch {
    // Clearing client state proceeds even if backend is offline
  }
}

export function getGoogleClientId() {
  return (import.meta.env.VITE_GOOGLE_CLIENT_ID || '').trim();
}

export function loadGoogleIdentityScript() {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new Error('Google Sign-In is only available in the browser.'));
  }

  if (window.google?.accounts?.id) {
    return Promise.resolve(window.google.accounts.id);
  }

  if (gsiScriptPromise) {
    return gsiScriptPromise;
  }

  gsiScriptPromise = new Promise((resolve, reject) => {
    const existingScript = document.querySelector(`script[src="${GOOGLE_GSI_SCRIPT_SRC}"]`);
    const script = existingScript || document.createElement('script');

    let settled = false;
    const cleanup = () => {
      script.removeEventListener('load', onLoad);
      script.removeEventListener('error', onError);
    };

    const fail = (message) => {
      if (settled) return;
      settled = true;
      cleanup();
      gsiScriptPromise = null;
      if (!existingScript && script.parentNode) {
        script.parentNode.removeChild(script);
      }
      reject(new Error(message));
    };

    const onLoad = () => {
      if (settled) return;
      if (window.google?.accounts?.id) {
        settled = true;
        cleanup();
        resolve(window.google.accounts.id);
      } else {
        fail('Google Sign-In SDK loaded, but Google Identity Services failed to initialize.');
      }
    };

    const onError = () => {
      fail('Failed to load Google Sign-In. Please check your internet connection or disable blockers.');
    };

    const timeoutId = setTimeout(() => {
      if (!settled && !window.google?.accounts?.id) {
        fail('Google Sign-In took too long to load. Please try again.');
      }
    }, 10000);

    script.addEventListener('load', () => {
      clearTimeout(timeoutId);
      onLoad();
    });
    script.addEventListener('error', () => {
      clearTimeout(timeoutId);
      onError();
    });

    if (!existingScript) {
      script.src = GOOGLE_GSI_SCRIPT_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    } else if (window.google?.accounts?.id) {
      clearTimeout(timeoutId);
      onLoad();
    }
  });

  return gsiScriptPromise;
}
