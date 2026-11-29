import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Loader2, RefreshCw } from 'lucide-react';
import {
  getGoogleClientId,
  loadGoogleIdentityScript,
  loginWithGoogle,
} from '../services/authClient';

export function GoogleLogoIcon({ className = 'size-5' }) {
  return (
    <svg className={className} viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24Z"
      />
      <path
        fill="#FBBC05"
        d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14Z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96Z"
      />
    </svg>
  );
}

export function GmailOAuthButton({
  mode = 'login',
  onOAuthSuccess,
  onOAuthError,
  disabled = false,
  className = '',
}) {
  const buttonContainerRef = useRef(null);
  const renderedWidthRef = useRef(0);
  const onSuccessRef = useRef(onOAuthSuccess);
  const onErrorRef = useRef(onOAuthError);

  const [scriptStatus, setScriptStatus] = useState('loading');
  const [scriptError, setScriptError] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [retryCount, setRetryCount] = useState(0);

  const clientId = getGoogleClientId();

  useEffect(() => {
    onSuccessRef.current = onOAuthSuccess;
    onErrorRef.current = onOAuthError;
  }, [onOAuthSuccess, onOAuthError]);

  const handleCredentialResponse = useCallback(async (response) => {
    if (!response?.credential) {
      onErrorRef.current?.('Google Sign-In did not return a valid credential. Please try again.');
      return;
    }

    setVerifying(true);
    try {
      const authData = await loginWithGoogle({ credential: response.credential });
      onSuccessRef.current?.(authData);
    } catch (error) {
      onErrorRef.current?.(error.message || 'Google Sign-In failed. Please try again.');
    } finally {
      setVerifying(false);
    }
  }, []);

  const renderGisButton = useCallback(
    (googleAccountsId) => {
      const container = buttonContainerRef.current;
      if (!container) return;

      const availableWidth = container.parentElement?.clientWidth || container.clientWidth || 360;
      const targetWidth = Math.min(400, Math.max(240, Math.floor(availableWidth)));

      renderedWidthRef.current = targetWidth;
      container.innerHTML = '';

      googleAccountsId.renderButton(container, {
        type: 'standard',
        theme: 'outline',
        size: 'large',
        text: mode === 'signup' ? 'signup_with' : 'continue_with',
        shape: 'rectangular',
        logo_alignment: 'left',
        width: targetWidth,
        locale: 'en',
      });
    },
    [mode]
  );

  useEffect(() => {
    if (!clientId) {
      setScriptStatus('error');
      setScriptError('Google Sign-In is unavailable: VITE_GOOGLE_CLIENT_ID is not configured.');
      return;
    }

    let cancelled = false;
    setScriptStatus('loading');
    setScriptError('');

    loadGoogleIdentityScript()
      .then((googleAccountsId) => {
        if (cancelled) return;

        googleAccountsId.initialize({
          client_id: clientId,
          callback: handleCredentialResponse,
          ux_mode: 'popup',
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        renderGisButton(googleAccountsId);
        setScriptStatus('ready');
      })
      .catch((error) => {
        if (cancelled) return;
        setScriptStatus('error');
        setScriptError(error.message || 'Unable to load Google Sign-In.');
      });

    return () => {
      cancelled = true;
    };
  }, [clientId, retryCount, handleCredentialResponse, renderGisButton]);

  useEffect(() => {
    if (scriptStatus !== 'ready' || !window.google?.accounts?.id) return;
    const container = buttonContainerRef.current;
    if (!container || typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver((entries) => {
      const width = entries[0]?.contentRect?.width;
      if (!width) return;
      const clamped = Math.min(400, Math.max(240, Math.floor(width)));
      if (Math.abs(clamped - renderedWidthRef.current) >= 12) {
        renderGisButton(window.google.accounts.id);
      }
    });

    observer.observe(container.parentElement || container);
    return () => observer.disconnect();
  }, [scriptStatus, renderGisButton]);

  if (scriptStatus === 'error') {
    return (
      <div
        className={`w-full rounded-12 border border-red-200 bg-red-50/70 p-3 flex items-center justify-between gap-3 text-[13px] text-red-700 ${className}`}
      >
        <div className="flex items-start gap-2 min-w-0">
          <AlertCircle className="size-4 shrink-0 mt-0.5 text-red-600" />
          <span className="leading-snug">{scriptError}</span>
        </div>
        {clientId && (
          <button
            type="button"
            onClick={() => setRetryCount((c) => c + 1)}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-8 bg-white border border-red-200 hover:bg-red-50 text-red-700 font-semibold text-[12px] shrink-0 cursor-pointer"
          >
            <RefreshCw className="size-3.5" />
            <span>Retry</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative w-full min-h-[44px] flex items-center justify-center ${
        disabled || verifying ? 'opacity-65 pointer-events-none' : ''
      } ${className}`}
    >
      {scriptStatus === 'loading' && (
        <div className="w-full h-[44px] rounded-10 border border-[#dce6f0] bg-[#f8fbfe] flex items-center justify-center gap-2.5 text-[14px] font-semibold text-[#637b97]">
          <Loader2 className="size-4 animate-spin text-[#006cf9]" />
          <span>Loading Google Sign-In...</span>
        </div>
      )}

      <div
        ref={buttonContainerRef}
        className={`w-full flex justify-center ${scriptStatus === 'ready' ? 'block' : 'hidden'}`}
      />

      {verifying && (
        <div className="absolute inset-0 rounded-10 bg-white/90 border border-[#dce6f0] flex items-center justify-center gap-2.5 text-[14px] font-semibold text-[#071b38]">
          <Loader2 className="size-4 animate-spin text-[#006cf9]" />
          <span>Verifying with Google...</span>
        </div>
      )}
    </div>
  );
}
