export const AUTH_PAGES = ['login', 'signup', 'forgot-password'];

export const ROUTE_CONFIG = {
  home: {
    path: '/',
    protected: false,
    authOnly: false,
    label: 'Home',
    title: 'EduPath Cambodia · Discover Your Path to a Brighter Future',
  },
  universities: {
    path: '/universities',
    protected: false,
    authOnly: false,
    label: 'Universities',
    title: 'Universities · EduPath Cambodia',
  },
  'university-detail': {
    path: '/universities',
    protected: false,
    authOnly: false,
    label: 'University Details',
    title: 'University Profile · EduPath Cambodia',
  },
  majors: {
    path: '/majors',
    protected: false,
    authOnly: false,
    label: 'Majors',
    title: 'Majors · EduPath Cambodia',
  },
  scholarships: {
    path: '/scholarships',
    protected: false,
    authOnly: false,
    label: 'Scholarships',
    title: 'Scholarships · EduPath Cambodia',
  },
  events: {
    path: '/events',
    protected: false,
    authOnly: false,
    label: 'Events',
    title: 'Events · EduPath Cambodia',
  },
  guidance: {
    path: '/guidance',
    protected: false,
    authOnly: false,
    label: 'AI Career Guidance',
    title: 'AI Career Guidance · EduPath Cambodia',
  },
  favorites: {
    path: '/favorites',
    protected: true,
    authOnly: false,
    label: 'Saved Shortlist',
    title: 'Saved Shortlist · EduPath Cambodia',
  },
  admin: {
    path: '/admin',
    protected: true,
    requiredRole: 'admin',
    authOnly: false,
    label: 'Dashboard',
    title: 'Admin Dashboard · EduPath Cambodia',
  },
  login: {
    path: '/login',
    protected: false,
    authOnly: true,
    label: 'Log In',
    title: 'Log In · EduPath Cambodia',
  },
  signup: {
    path: '/signup',
    protected: false,
    authOnly: true,
    label: 'Sign Up',
    title: 'Create Account · EduPath Cambodia',
  },
  'forgot-password': {
    path: '/forgot-password',
    protected: false,
    authOnly: true,
    label: 'Reset Password',
    title: 'Reset Password · EduPath Cambodia',
  },
  'verify-email': {
    path: '/verify-email',
    protected: false,
    authOnly: false,
    label: 'Verify Email',
    title: 'Verify Email · EduPath Cambodia',
  },
  'reset-password': {
    path: '/reset-password',
    protected: false,
    authOnly: false,
    label: 'Set New Password',
    title: 'Reset Password · EduPath Cambodia',
  },
};

export function isAuthPage(page) {
  return AUTH_PAGES.includes(page);
}

export function isProtectedPage(page) {
  return Boolean(ROUTE_CONFIG[page]?.protected);
}

export function getRequiredRole(page) {
  return ROUTE_CONFIG[page]?.requiredRole || null;
}

export function hasRoleAccess(page, user) {
  const requiredRole = getRequiredRole(page);
  if (!requiredRole) return true;
  return String(user?.role || '').toLowerCase() === requiredRole.toLowerCase();
}

export function getRouteLabel(page) {
  return ROUTE_CONFIG[page]?.label || 'this page';
}

export function getRouteTitle(page) {
  return ROUTE_CONFIG[page]?.title || ROUTE_CONFIG.home.title;
}

export function getPathForRoute(page, universityId = null) {
  if (page === 'university-detail' && universityId) {
    return `/universities/${encodeURIComponent(universityId)}`;
  }
  return ROUTE_CONFIG[page]?.path || '/';
}

export function parsePathToRoute(pathname = '/') {
  const cleanPath = (pathname || '/').replace(/\/+$/, '') || '/';
  const lowerPath = cleanPath.toLowerCase();

  if (lowerPath === '/') return { page: 'home', universityId: null };
  if (lowerPath === '/login') return { page: 'login', universityId: null };
  if (lowerPath === '/signup') return { page: 'signup', universityId: null };
  if (lowerPath === '/forgot-password') return { page: 'forgot-password', universityId: null };
  if (lowerPath === '/verify-email') return { page: 'verify-email', universityId: null };
  if (lowerPath === '/reset-password') return { page: 'reset-password', universityId: null };
  if (lowerPath === '/universities') return { page: 'universities', universityId: null };

  const uniMatch = cleanPath.match(/^\/universities\/([^/]+)$/i);
  if (uniMatch) {
    return {
      page: 'university-detail',
      universityId: decodeURIComponent(uniMatch[1]),
    };
  }

  if (lowerPath === '/majors') return { page: 'majors', universityId: null };
  if (lowerPath === '/scholarships') return { page: 'scholarships', universityId: null };
  if (lowerPath === '/events') return { page: 'events', universityId: null };
  if (lowerPath === '/guidance') return { page: 'guidance', universityId: null };
  if (lowerPath === '/favorites') return { page: 'favorites', universityId: null };
  if (lowerPath === '/admin') return { page: 'admin', universityId: null };

  return { page: 'home', universityId: null };
}

export function sanitizeRedirectPath(rawRedirect) {
  if (!rawRedirect || typeof rawRedirect !== 'string') return null;
  const trimmed = rawRedirect.trim();
  if (!trimmed.startsWith('/') || trimmed.startsWith('//')) return null;

  const pathname = trimmed.split('?')[0].split('#')[0];
  const parsed = parsePathToRoute(pathname);
  if (
    isAuthPage(parsed.page) ||
    parsed.page === 'verify-email' ||
    parsed.page === 'reset-password'
  ) {
    return null;
  }

  return getPathForRoute(parsed.page, parsed.universityId);
}

export function extractRedirectFromSearch(search = '') {
  if (!search) return null;
  const params = new URLSearchParams(search);
  return sanitizeRedirectPath(params.get('redirect'));
}

export function buildAuthUrl(authPage = 'login', redirectPath = null) {
  const basePath = getPathForRoute(isAuthPage(authPage) ? authPage : 'login');
  const safeRedirect = sanitizeRedirectPath(redirectPath);
  if (!safeRedirect) return basePath;
  return `${basePath}?redirect=${encodeURIComponent(safeRedirect)}`;
}

export function extractTokenFromSearch(search = '') {
  if (!search) return null;
  const params = new URLSearchParams(search);
  const rawToken = params.get('token');
  if (!rawToken || typeof rawToken !== 'string') return null;
  const trimmed = rawToken.trim();
  return trimmed || null;
}

function buildTokenUrl(page, token = null) {
  const basePath = getPathForRoute(page);
  const trimmed = typeof token === 'string' ? token.trim() : '';
  if (!trimmed) return basePath;
  return `${basePath}?token=${encodeURIComponent(trimmed)}`;
}

export function buildVerifyEmailUrl(token = null) {
  return buildTokenUrl('verify-email', token);
}

export function buildResetPasswordUrl(token = null) {
  return buildTokenUrl('reset-password', token);
}
