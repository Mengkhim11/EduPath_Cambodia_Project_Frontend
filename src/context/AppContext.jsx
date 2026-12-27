import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { catalogService, catalogTypes } from '../services/catalogService';
import { logoutSession } from '../services/authClient';
import { aiService } from '../services/aiService';
import { BusyLabel } from '../components/Loading';
import { getStoredAccessToken, setStoredAccessToken } from '../services/api';
import {
  buildAuthUrl,
  buildResetPasswordUrl,
  buildVerifyEmailUrl,
  extractRedirectFromSearch,
  extractTokenFromSearch,
  getPathForRoute,
  getRouteLabel,
  getRouteTitle,
  hasRoleAccess,
  isAuthPage,
  isProtectedPage,
  parsePathToRoute,
  sanitizeRedirectPath,
} from '../routes/routeConfig';

const AppContext = createContext();

const USER_STORAGE_KEY = 'edupath_user';
const AI_CHAT_STORAGE_PREFIX = 'edupath_ai_chat_v1_';

function createWelcomeMessage(lang = 'en') {
  return {
    id: 'welcome',
    role: 'model',
    type: 'text',
    text:
      lang === 'km'
        ? 'សួស្តី! ខ្ញុំជា **EduPath AI** ទីប្រឹក្សាសិក្សា និងអាជីពរបស់អ្នក។\n\nអ្នកអាចសួរសំណួរ ឬវាយពាក្យគន្លឹះណាមួយនៅខាងក្រោម ឬចុច **ស្វែងរកជំនាញ និងសាលា** ដើម្បីឆ្លើយសំណួរណែនាំ!'
        : 'Hello! I am **EduPath AI**, your personal Cambodian education & career counselor.\n\nYou can **chat freely** with me, **click any keyword** below to get instant guidance, or click **Find My Major & University** to answer quick questions (by picking options or writing your own answer) so I can suggest the best majors and schools for you!',
  };
}

const DEFAULT_AI_GUIDED_STATE = {
  active: false,
  loadingQuestions: false,
  questions: [],
  currentIndex: 0,
  answers: [],
  selectedOption: null,
  customText: '',
  analyzing: false,
  pendingAnalysis: false,
};

function getAiStorageKey(user) {
  return `${AI_CHAT_STORAGE_PREFIX}${user?.id ?? user?.email ?? 'guest'}`;
}

function loadStoredAiSession(user) {
  try {
    const raw = localStorage.getItem(getAiStorageKey(user));
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        transferId: parsed.transferId,
        draft: typeof parsed.draft === 'string' ? parsed.draft : '',
        lang: parsed.lang === 'km' ? 'km' : 'en',
        messages:
          Array.isArray(parsed.messages) && parsed.messages.length > 0
            ? parsed.messages
            : [createWelcomeMessage(parsed.lang === 'km' ? 'km' : 'en')],
        guidedState: parsed.guidedState
          ? {
              ...DEFAULT_AI_GUIDED_STATE,
              ...parsed.guidedState,
              loadingQuestions: false,
              analyzing: false,
            }
          : DEFAULT_AI_GUIDED_STATE,
      };
    }
  } catch {
    // Ignore storage errors
  }
  return {
    draft: '',
    lang: 'en',
    messages: [createWelcomeMessage('en')],
    guidedState: DEFAULT_AI_GUIDED_STATE,
  };
}

function mergeAiMessages(existing, imported) {
  const ids = new Set(existing.map(message => message.id));
  return [...existing, ...imported.filter(message => {
    if (ids.has(message.id)) return false;
    ids.add(message.id);
    return true;
  })];
}

function loadStoredUser() {
  try {
    const raw = localStorage.getItem(USER_STORAGE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function resolveInitialNavigation(initialUser) {
  if (typeof window === 'undefined') {
    return {
      page: 'home',
      universityId: null,
      redirectTarget: null,
      urlQueryRedirect: null,
      authNotice: null,
      verifyToken: null,
      resetToken: null,
      urlToSync: null,
    };
  }

  const { pathname, search } = window.location;
  const parsed = parsePathToRoute(pathname);
  const queryRedirect = extractRedirectFromSearch(search);
  const queryToken = extractTokenFromSearch(search);

  if (isProtectedPage(parsed.page) && !initialUser) {
    const targetPath = getPathForRoute(parsed.page, parsed.universityId);
    return {
      page: 'login',
      universityId: null,
      redirectTarget: targetPath,
      urlQueryRedirect: targetPath,
      authNotice: `Please sign in to access ${getRouteLabel(parsed.page)}.`,
      verifyToken: null,
      resetToken: null,
      urlToSync: buildAuthUrl('login', targetPath),
    };
  }

  if (isProtectedPage(parsed.page) && initialUser && !hasRoleAccess(parsed.page, initialUser)) {
    return {
      page: 'home',
      universityId: null,
      redirectTarget: null,
      urlQueryRedirect: null,
      authNotice: null,
      verifyToken: null,
      resetToken: null,
      urlToSync: '/',
    };
  }

  if (isAuthPage(parsed.page) && initialUser) {
    const dest = queryRedirect || '/';
    const destParsed = parsePathToRoute(dest);
    return {
      page: destParsed.page,
      universityId: destParsed.universityId || null,
      redirectTarget: null,
      urlQueryRedirect: null,
      authNotice: null,
      verifyToken: null,
      resetToken: null,
      urlToSync: dest,
    };
  }

  const canonicalPath = isAuthPage(parsed.page)
    ? buildAuthUrl(parsed.page, queryRedirect)
    : parsed.page === 'reset-password'
      ? pathname + search
    : parsed.page === 'verify-email'
      ? buildVerifyEmailUrl(queryToken)
      : parsed.page === 'reset-password'
        ? buildResetPasswordUrl(queryToken)
        : getPathForRoute(parsed.page, parsed.universityId);

  const currentFull = `${pathname}${search}`;
  return {
    page: parsed.page,
    universityId: parsed.universityId || null,
    redirectTarget: isAuthPage(parsed.page) ? queryRedirect : null,
    urlQueryRedirect: isAuthPage(parsed.page) ? queryRedirect : null,
    authNotice:
      isAuthPage(parsed.page) && queryRedirect
        ? `Please sign in to access ${getRouteLabel(parsePathToRoute(queryRedirect).page)}.`
        : null,
    verifyToken: parsed.page === 'verify-email' ? queryToken : null,
    resetToken: parsed.page === 'reset-password' ? queryToken : null,
    urlToSync: currentFull !== canonicalPath ? canonicalPath : null,
  };
}

export function AppProvider({ children }) {
  const initialUserRef = useRef(loadStoredUser());
  const initialNavRef = useRef(resolveInitialNavigation(initialUserRef.current));

  const [currentUser, setCurrentUser] = useState(initialUserRef.current);

  const [currentPage, setCurrentPage] = useState(initialNavRef.current.page);
  const [selectedUniversityId, setSelectedUniversityId] = useState(
    initialNavRef.current.universityId
  );
  const [redirectTarget, setRedirectTarget] = useState(initialNavRef.current.redirectTarget);
  const [urlQueryRedirect, setUrlQueryRedirect] = useState(
    initialNavRef.current.urlQueryRedirect
  );
  const [authRedirectNotice, setAuthRedirectNotice] = useState(initialNavRef.current.authNotice);
  const [verifyToken, setVerifyToken] = useState(initialNavRef.current.verifyToken);
  const [resetToken, setResetToken] = useState(initialNavRef.current.resetToken);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedLocation, setSelectedLocation] = useState('All locations');
  const [activeModal, setActiveModal] = useState(null);
  const [modalData, setModalData] = useState(null);
  const [toastMessage, setToastMessage] = useState(null);
  const [aiLaunchRequest, setAiLaunchRequest] = useState(null);

  const initialAiRef = useRef(loadStoredAiSession(initialUserRef.current));
  const [aiLang, setAiLang] = useState(initialAiRef.current.lang);
  const [aiMessages, setAiMessages] = useState(initialAiRef.current.messages);
  const [aiGuidedState, setAiGuidedState] = useState(initialAiRef.current.guidedState);
  const [aiDraft, setAiDraft] = useState(initialAiRef.current.draft);
  const [aiChatLoading, setAiChatLoading] = useState(false);
  const [aiOwner, setAiOwner] = useState(getAiStorageKey(initialUserRef.current));
  const [aiImportAttempt, setAiImportAttempt] = useState(0);
  const [aiImport, setAiImport] = useState(null);
  const aiKey = getAiStorageKey(currentUser);
  const onGuidance = currentPage === 'guidance';
  const aiOwnerRef = useRef(aiKey);
  aiOwnerRef.current = aiKey;

  useEffect(() => {
    if (aiOwner !== aiKey) {
      const loaded = loadStoredAiSession(currentUser);
      setAiOwner(aiKey);
      setAiLang(loaded.lang);
      setAiMessages(loaded.messages);
      setAiGuidedState(loaded.guidedState);
      setAiDraft(loaded.draft);
      setAiChatLoading(false);
    }
  }, [currentUser, aiKey, aiOwner]);

  useEffect(() => {
    if (!currentUser) return;
    const guest = loadStoredAiSession(null);
    const messages = guest.messages.filter(message => message.id !== 'welcome' && message.type !== 'error');
    if (!onGuidance && !messages.length && !guest.draft) return;
    let active = true;
    const guestKey = getAiStorageKey(null);
    const load = async () => {
      const rawGuest = localStorage.getItem(guestKey);
      if (messages.length) {
        const transferId = guest.transferId || crypto.randomUUID();
        const pendingGuest = JSON.stringify({ ...guest, transferId });
        localStorage.setItem(guestKey, pendingGuest);
        await aiService.importGuestChat(transferId, { ...guest, messages });
        if (!active || aiOwnerRef.current !== aiKey) return;
        const account = loadStoredAiSession(currentUser);
        const merged = mergeAiMessages(account.messages, messages);
        const session = {
          lang: guest.lang,
          messages: merged,
          draft: guest.draft || account.draft,
          guidedState: guest.guidedState.active ? guest.guidedState : account.guidedState,
        };
        localStorage.setItem(aiKey, JSON.stringify(session));
        if (localStorage.getItem(guestKey) === pendingGuest) localStorage.removeItem(guestKey);
        setAiMessages(merged);
        setAiLang(guest.lang);
        setAiGuidedState(session.guidedState);
        setAiDraft(session.draft);
      } else if (!localStorage.getItem(aiKey)) {
        const conversations = await aiService.listImportedChats();
        if (!active || aiOwnerRef.current !== aiKey) return;
        const restored = conversations.reduce((all, chat) => mergeAiMessages(all, chat.messages), []);
        if (restored.length) setAiMessages(restored);
      }
      if (!messages.length && rawGuest && guest.draft && active && aiOwnerRef.current === aiKey) {
        setAiDraft(previous => previous || guest.draft);
      }
    };
    setAiImport({ key: aiKey, loading: true });
    load().then(() => {
      if (active) setAiImport({ key: aiKey });
    }, error => {
      if (active) setAiImport({ key: aiKey, error: error.message || 'Could not save your guest chat.' });
    });
    return () => { active = false; };
  }, [aiKey, aiImportAttempt, onGuidance, currentUser]);

  useEffect(() => {
    if (aiOwner !== aiKey || (currentUser && (aiImport?.key !== aiKey || aiImport.loading))) return;
    try {
      localStorage.setItem(
        aiKey,
        JSON.stringify({
          lang: aiLang,
          messages: aiMessages,
          draft: aiDraft,
          guidedState: {
            ...aiGuidedState,
            loadingQuestions: false,
            analyzing: false,
          },
        })
      );
    } catch {
      // Ignore storage quota errors
    }
  }, [currentUser, currentPage, aiKey, aiOwner, aiImport, aiLang, aiMessages, aiGuidedState, aiDraft]);

  const currentUserRef = useRef(currentUser);
  const currentPageRef = useRef(currentPage);
  const selectedUniRef = useRef(selectedUniversityId);
  const redirectTargetRef = useRef(redirectTarget);
  const urlQueryRedirectRef = useRef(urlQueryRedirect);

  currentUserRef.current = currentUser;
  currentPageRef.current = currentPage;
  selectedUniRef.current = selectedUniversityId;
  redirectTargetRef.current = redirectTarget;
  urlQueryRedirectRef.current = urlQueryRedirect;

  const favoriteOwner = String(currentUser?.role).toLowerCase() === 'student' ? currentUser?.id : null;
  const [savedState, setSavedState] = useState(null);
  const [favoritesRequest, setFavoritesRequest] = useState(0);
  const favoriteSession = useRef(null);
  const savingFavorites = useRef(new Set());
  const favorites = favoriteOwner && savedState?.owner === favoriteOwner ? savedState.items : {};
  const favoritesError = savedState?.owner === favoriteOwner ? savedState?.error : '';
  const favoritesLoading = Boolean(favoriteOwner && savedState?.owner !== favoriteOwner);
  const retryFavorites = () => {
    setSavedState(null);
    setFavoritesRequest(value => value + 1);
  };

  useEffect(() => {
    const session = {};
    favoriteSession.current = session;
    savingFavorites.current.clear();
    if (!favoriteOwner) return;
    Promise.all(catalogTypes.map(async type => [type, await catalogService.saved(type)])).then(entries => {
      if (favoriteSession.current === session) setSavedState({ owner: favoriteOwner, items: Object.fromEntries(entries) });
    }, error => {
      if (favoriteSession.current === session) setSavedState({ owner: favoriteOwner, items: {}, error: error.message });
    });
    return () => { favoriteSession.current = null; };
  }, [favoriteOwner, favoritesRequest]);

  useEffect(() => {
    try {
      if (currentUser) {
        localStorage.setItem(USER_STORAGE_KEY, JSON.stringify(currentUser));
      } else {
        localStorage.removeItem(USER_STORAGE_KEY);
      }
    } catch (e) {
      console.error(e);
    }
  }, [currentUser]);

  useEffect(() => {
    if (typeof window !== 'undefined' && initialNavRef.current.urlToSync) {
      window.history.replaceState(null, '', initialNavRef.current.urlToSync);
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.title = getRouteTitle(currentPage);
    }
  }, [currentPage]);

  const showToast = useCallback((message) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 3200);
  }, []);

  const syncHistoryUrl = useCallback((nextUrl, replace = false) => {
    if (typeof window === 'undefined') return;
    const currentUrl = `${window.location.pathname}${window.location.search}`;
    if (currentUrl === nextUrl) return;
    if (replace) {
      window.history.replaceState(null, '', nextUrl);
    } else {
      window.history.pushState(null, '', nextUrl);
    }
  }, []);

  const navigateTo = useCallback(
    (page, universityId = null, options = {}) => {
      const { replace = false, redirectTo, authNotice } = options;
      const activeUser = currentUserRef.current;

      setActiveModal(null);
      setModalData(null);

      // Guard protected routes for unauthenticated users
      if (isProtectedPage(page) && !activeUser) {
        const nextUni = universityId || selectedUniRef.current;
        const intendedPath = getPathForRoute(page, nextUni);
        const notice = authNotice || `Please sign in to access ${getRouteLabel(page)}.`;
        const authUrl = buildAuthUrl('login', intendedPath);

        redirectTargetRef.current = intendedPath;
        urlQueryRedirectRef.current = intendedPath;
        currentPageRef.current = 'login';

        setRedirectTarget(intendedPath);
        setUrlQueryRedirect(intendedPath);
        setAuthRedirectNotice(notice);
        setCurrentPage('login');
        syncHistoryUrl(authUrl, replace);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Guard role-restricted routes (e.g. admin dashboard)
      if (isProtectedPage(page) && activeUser && !hasRoleAccess(page, activeUser)) {
        currentPageRef.current = 'home';
        setCurrentPage('home');
        syncHistoryUrl('/', true);
        showToast('Access denied. Admin role is required.');
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Redirect authenticated users away from auth pages
      if (isAuthPage(page) && activeUser) {
        const fallback = sanitizeRedirectPath(redirectTo) || redirectTargetRef.current || '/';
        const parsedDest = parsePathToRoute(fallback);
        const destUni = parsedDest.universityId || selectedUniRef.current;
        const destUrl = getPathForRoute(parsedDest.page, destUni);

        redirectTargetRef.current = null;
        urlQueryRedirectRef.current = null;
        currentPageRef.current = parsedDest.page;
        if (parsedDest.universityId) {
          selectedUniRef.current = parsedDest.universityId;
          setSelectedUniversityId(parsedDest.universityId);
        }

        setRedirectTarget(null);
        setUrlQueryRedirect(null);
        setAuthRedirectNotice(null);
        setCurrentPage(parsedDest.page);
        syncHistoryUrl(destUrl, true);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Navigating to an auth page (/login, /signup, /forgot-password)
      if (isAuthPage(page)) {
        const explicitRedirect = sanitizeRedirectPath(redirectTo);
        let nextRedirectTarget = redirectTargetRef.current;
        let nextQueryRedirect = urlQueryRedirectRef.current;
        let nextNotice = authNotice;

        if (redirectTo !== undefined) {
          nextRedirectTarget = explicitRedirect;
          nextQueryRedirect = explicitRedirect;
        } else if (!isAuthPage(currentPageRef.current)) {
          nextRedirectTarget =
            currentPageRef.current === 'verify-email' ||
            currentPageRef.current === 'reset-password'
              ? '/'
              : getPathForRoute(currentPageRef.current, selectedUniRef.current);
          nextQueryRedirect = null;
          nextNotice = null;
        }

        const authUrl = buildAuthUrl(page, nextQueryRedirect);

        redirectTargetRef.current = nextRedirectTarget;
        urlQueryRedirectRef.current = nextQueryRedirect;
        currentPageRef.current = page;

        setRedirectTarget(nextRedirectTarget);
        setUrlQueryRedirect(nextQueryRedirect);
        setVerifyToken(null);
        setResetToken(null);
        if (nextNotice !== undefined) {
          setAuthRedirectNotice(nextNotice);
        }
        setCurrentPage(page);
        syncHistoryUrl(authUrl, replace);
        window.scrollTo({ top: 0, behavior: 'smooth' });
        return;
      }

      // Public or authenticated protected page
      const nextUni = universityId || selectedUniRef.current;
      if (universityId) {
        selectedUniRef.current = universityId;
        setSelectedUniversityId(universityId);
      }

      const nextVerifyToken = page === 'verify-email' ? (options.token ?? null) : null;
      const nextResetToken = page === 'reset-password' ? (options.token ?? null) : null;
      const targetUrl =
        page === 'verify-email'
          ? buildVerifyEmailUrl(nextVerifyToken)
          : page === 'reset-password'
            ? buildResetPasswordUrl(nextResetToken)
            : getPathForRoute(page, nextUni);

      redirectTargetRef.current = null;
      urlQueryRedirectRef.current = null;
      currentPageRef.current = page;

      setRedirectTarget(null);
      setUrlQueryRedirect(null);
      setAuthRedirectNotice(null);
      setVerifyToken(nextVerifyToken);
      setResetToken(nextResetToken);
      setCurrentPage(page);
      syncHistoryUrl(targetUrl, replace);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [syncHistoryUrl]
  );

  const navigateToPath = useCallback(
    (rawPath, options = {}) => {
      const [pathname = '/', search = ''] = (rawPath || '/').split('?');
      const parsed = parsePathToRoute(pathname);
      const searchStr = search ? `?${search}` : '';
      const queryRedirect = extractRedirectFromSearch(searchStr);
      const queryToken = extractTokenFromSearch(searchStr);
      navigateTo(parsed.page, parsed.universityId, {
        ...options,
        token: options.token !== undefined ? options.token : queryToken,
        redirectTo: options.redirectTo !== undefined ? options.redirectTo : queryRedirect,
      });
    },
    [navigateTo]
  );

  const requireAuth = useCallback(
    (targetPath = null, notice = 'Please sign in to continue.') => {
      if (currentUserRef.current) {
        return true;
      }
      const intended =
        sanitizeRedirectPath(targetPath) ||
        getPathForRoute(currentPageRef.current, selectedUniRef.current);
      showToast(notice);
      navigateTo('login', null, {
        redirectTo: intended,
        authNotice: notice,
      });
      return false;
    },
    [navigateTo, showToast]
  );

  // Sync browser Back/Forward navigation
  useEffect(() => {
    const handlePopState = () => {
      const { pathname, search } = window.location;
      const parsed = parsePathToRoute(pathname);
      const queryRedirect = extractRedirectFromSearch(search);
      const activeUser = currentUserRef.current;

      setActiveModal(null);
      setModalData(null);

      if (isProtectedPage(parsed.page) && !activeUser) {
        const intended = getPathForRoute(parsed.page, parsed.universityId);
        const notice = `Please sign in to access ${getRouteLabel(parsed.page)}.`;
        redirectTargetRef.current = intended;
        urlQueryRedirectRef.current = intended;
        currentPageRef.current = 'login';

        setRedirectTarget(intended);
        setUrlQueryRedirect(intended);
        setAuthRedirectNotice(notice);
        setCurrentPage('login');
        syncHistoryUrl(buildAuthUrl('login', intended), true);
        return;
      }

      if (isAuthPage(parsed.page) && activeUser) {
        const dest = queryRedirect || '/';
        const destParsed = parsePathToRoute(dest);
        currentPageRef.current = destParsed.page;
        if (destParsed.universityId) {
          selectedUniRef.current = destParsed.universityId;
          setSelectedUniversityId(destParsed.universityId);
        }
        redirectTargetRef.current = null;
        urlQueryRedirectRef.current = null;
        setRedirectTarget(null);
        setUrlQueryRedirect(null);
        setAuthRedirectNotice(null);
        setCurrentPage(destParsed.page);
        syncHistoryUrl(dest, true);
        return;
      }

      if (parsed.universityId) {
        selectedUniRef.current = parsed.universityId;
        setSelectedUniversityId(parsed.universityId);
      }
      currentPageRef.current = parsed.page;
      redirectTargetRef.current = isAuthPage(parsed.page) ? queryRedirect : null;
      urlQueryRedirectRef.current = isAuthPage(parsed.page) ? queryRedirect : null;
      setRedirectTarget(isAuthPage(parsed.page) ? queryRedirect : null);
      setUrlQueryRedirect(isAuthPage(parsed.page) ? queryRedirect : null);
      setVerifyToken(parsed.page === 'verify-email' ? extractTokenFromSearch(search) : null);
      setResetToken(parsed.page === 'reset-password' ? extractTokenFromSearch(search) : null);
      setAuthRedirectNotice(
        isAuthPage(parsed.page) && queryRedirect
          ? `Please sign in to access ${getRouteLabel(parsePathToRoute(queryRedirect).page)}.`
          : null
      );
      setCurrentPage(parsed.page);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [syncHistoryUrl]);

  const completeAuthLogin = useCallback(
    (user, token = null, message = null) => {
      currentUserRef.current = user;
      setCurrentUser(user);
      setStoredAccessToken(token);

      const destination = redirectTargetRef.current || '/';
      navigateToPath(destination, { replace: true });

      if (message) {
        showToast(message);
      }
    },
    [navigateToPath, showToast]
  );

  const [signingOut, setSigningOut] = useState(false);
  const logout = useCallback(async () => {
    setSigningOut(true);
    try {
      await logoutSession();
    } finally {
      setSigningOut(false);
    }
    currentUserRef.current = null;
    setCurrentUser(null);
    setStoredAccessToken(null);

    if (isProtectedPage(currentPageRef.current)) {
      navigateTo('home', null, { replace: true });
    }
    showToast('Signed out of EduPath.');
  }, [navigateTo, showToast]);

  const toggleFavorite = useCallback(async (type, id) => {
    if (!requireAuth(null, 'Please sign in to save items to your shortlist.')) return;
    if (!favoriteOwner) return showToast('Sign in with a student account to save items.');
    if (favoritesLoading || favoritesError) return showToast('Saved items are unavailable. Open your shortlist to retry.');
    if (!catalogTypes.includes(type) || !Number.isSafeInteger(Number(id))) return;
    const key = type + ':' + id;
    const pending = savingFavorites.current;
    if (pending.has(key)) return;
    pending.add(key);
    const session = favoriteSession.current;
    const exists = (favorites[type] || []).some(item => String(item.id) === String(id));
    try {
      const item = exists ? null : await catalogService.detail(type, id);
      if (favoriteSession.current !== session || String(currentUserRef.current?.id) !== String(favoriteOwner)) return;
      await catalogService.setSaved(type, id, !exists);
      if (favoriteSession.current !== session) return;
      setSavedState(previous => {
        if (previous?.owner !== favoriteOwner) return previous;
        const items = (previous.items[type] || []).filter(row => String(row.id) !== String(id));
        return { ...previous, items: { ...previous.items, [type]: item ? [...items, item] : items } };
      });
      showToast(exists ? 'Removed from favorites.' : 'Saved to favorites.');
    } catch (error) {
      if (favoriteSession.current === session) showToast(error.message);
    } finally {
      if (favoriteSession.current === session) pending.delete(key);
    }
  }, [favoriteOwner, favorites, favoritesError, favoritesLoading, requireAuth, showToast]);

  const isFavorite = (type, id) => (favorites[type] || []).some(item => String(item.id) === String(id));
  const totalFavoritesCount = Object.values(favorites).reduce((total, rows) => total + rows.length, 0);

  const openModal = useCallback(
    (type, data = null) => {
      if (type === 'auth-modal') {
        navigateTo(data?.mode === 'signup' ? 'signup' : 'login');
        return;
      }
      setActiveModal(type);
      setModalData(data);
    },
    [navigateTo]
  );

  const closeModal = useCallback(() => {
    setActiveModal(null);
    setModalData(null);
  }, []);

  const openAiGuidance = useCallback(
    (request = null) => {
      if (request) {
        setAiLaunchRequest({ ...request, id: Date.now() });
      }
      navigateTo('guidance');
    },
    [navigateTo]
  );

  const clearAiLaunchRequest = useCallback(() => {
    setAiLaunchRequest(null);
  }, []);

  const resetAiChat = useCallback(
    (nextLang = aiLang) => {
      const welcome = [createWelcomeMessage(nextLang)];
      setAiMessages(welcome);
      setAiGuidedState(DEFAULT_AI_GUIDED_STATE);
      setAiChatLoading(false);
      setAiDraft('');
      try {
        localStorage.removeItem(getAiStorageKey(currentUserRef.current));
      } catch {
        // Ignore storage errors
      }
    },
    [aiLang]
  );

  return (
    <AppContext.Provider
      value={{
        currentPage,
        navigateTo,
        navigateToPath,
        requireAuth,
        redirectTarget,
        authRedirectNotice,
        verifyToken,
        resetToken,
        selectedUniversityId,
        setSelectedUniversityId,
        searchQuery,
        setSearchQuery,
        selectedLocation,
        setSelectedLocation,
        favorites,
        favoritesError,
        favoritesLoading,
        retryFavorites,
        toggleFavorite,
        isFavorite,
        totalFavoritesCount,
        activeModal,
        modalData,
        openModal,
        closeModal,
        showToast,
        aiLaunchRequest,
        openAiGuidance,
        clearAiLaunchRequest,
        aiLang: aiOwner === aiKey ? aiLang : 'en',
        setAiLang,
        aiMessages: aiOwner === aiKey ? aiMessages : [],
        setAiMessages: update => { if (aiOwnerRef.current === aiKey) setAiMessages(update); },
        aiGuidedState: aiOwner === aiKey ? aiGuidedState : DEFAULT_AI_GUIDED_STATE,
        setAiGuidedState: update => { if (aiOwnerRef.current === aiKey) setAiGuidedState(update); },
        aiChatLoading,
        setAiChatLoading: update => { if (aiOwnerRef.current === aiKey) setAiChatLoading(update); },
        aiDraft: aiOwner === aiKey ? aiDraft : '',
        setAiDraft: update => { if (aiOwnerRef.current === aiKey) setAiDraft(update); },
        aiImportLoading: Boolean(currentUser && (aiImport?.key !== aiKey || aiImport.loading)),
        aiImportError: aiImport?.key === aiKey ? aiImport.error : '',
        retryAiImport: () => setAiImportAttempt(attempt => attempt + 1),
        resetAiChat,
        currentUser,
        accessToken: getStoredAccessToken(),
        completeAuthLogin,
        logout,
      }}
    >
      {children}
      {(signingOut || toastMessage) && (
        <div className="fixed bottom-6 right-6 z-50 bg-[#071b38] text-white px-5 py-3 rounded-12 shadow-dropdown flex items-center gap-3">
          <span className="w-2 h-2 rounded-full bg-[#00a3b3]" />
          <span className="text-[14px] font-medium">{signingOut ? <BusyLabel>Signing out…</BusyLabel> : toastMessage}</span>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
