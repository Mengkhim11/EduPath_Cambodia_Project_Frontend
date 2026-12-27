import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildAuthUrl,
  buildVerifyEmailUrl,
  extractRedirectFromSearch,
  extractTokenFromSearch,
  getPathForRoute,
  isAuthPage,
  isProtectedPage,
  parsePathToRoute,
  sanitizeRedirectPath,
} from '../src/routes/routeConfig.js';

test('parses auth, public, and protected routes cleanly', () => {
  assert.deepEqual(parsePathToRoute('/'), { page: 'home', universityId: null });
  assert.deepEqual(parsePathToRoute('/login'), { page: 'login', universityId: null });
  assert.deepEqual(parsePathToRoute('/signup/'), { page: 'signup', universityId: null });
  assert.deepEqual(parsePathToRoute('/forgot-password'), { page: 'forgot-password', universityId: null });
  assert.deepEqual(parsePathToRoute('/verify-email'), { page: 'verify-email', universityId: null });
  assert.deepEqual(parsePathToRoute('/guidance'), { page: 'guidance', universityId: null });
  assert.deepEqual(parsePathToRoute('/favorites'), { page: 'favorites', universityId: null });
  assert.deepEqual(parsePathToRoute('/admin'), { page: 'admin', universityId: null });
  assert.deepEqual(parsePathToRoute('/universities/rupp'), { page: 'university-detail', universityId: 'rupp' });
  assert.deepEqual(parsePathToRoute('/unknown-path'), { page: 'home', universityId: null });
});

test('marks auth and protected pages accurately', () => {
  assert.equal(isAuthPage('login'), true);
  assert.equal(isAuthPage('signup'), true);
  assert.equal(isAuthPage('forgot-password'), true);
  assert.equal(isAuthPage('verify-email'), false);
  assert.equal(isAuthPage('home'), false);

  assert.equal(isProtectedPage('guidance'), false);
  assert.equal(isProtectedPage('favorites'), true);
  assert.equal(isProtectedPage('admin'), true);
  assert.equal(isProtectedPage('verify-email'), false);
  assert.equal(isProtectedPage('home'), false);
  assert.equal(isProtectedPage('universities'), false);
});

test('builds canonical paths and blocks unsafe or auth-loop redirects', () => {
  assert.equal(getPathForRoute('login'), '/login');
  assert.equal(getPathForRoute('signup'), '/signup');
  assert.equal(getPathForRoute('verify-email'), '/verify-email');
  assert.equal(getPathForRoute('university-detail', 'itc-phnom'), '/universities/itc-phnom');

  assert.equal(sanitizeRedirectPath('/guidance'), '/guidance');
  assert.equal(sanitizeRedirectPath('/universities/rupp'), '/universities/rupp');
  assert.equal(sanitizeRedirectPath('/login'), null);
  assert.equal(sanitizeRedirectPath('/verify-email'), null);
  assert.equal(sanitizeRedirectPath('//evil.example.com'), null);
  assert.equal(sanitizeRedirectPath('https://evil.example.com'), null);

  assert.equal(buildAuthUrl('login', '/guidance'), '/login?redirect=%2Fguidance');
  assert.equal(buildAuthUrl('signup', '/favorites'), '/signup?redirect=%2Ffavorites');
  assert.equal(buildAuthUrl('login', '/login'), '/login');
  assert.equal(extractRedirectFromSearch('?redirect=%2Ffavorites'), '/favorites');
  assert.equal(
    extractTokenFromSearch('?token=e75a68144c8d2fb8d39606e5b3efcc6f76d136dfdf39263a89cfc37027c55961'),
    'e75a68144c8d2fb8d39606e5b3efcc6f76d136dfdf39263a89cfc37027c55961'
  );
  assert.equal(
    buildVerifyEmailUrl('abc123'),
    '/verify-email?token=abc123'
  );
  assert.equal(buildVerifyEmailUrl(''), '/verify-email');
});
