import React, { useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { getPathForRoute, getRouteLabel, hasRoleAccess } from '../routes/routeConfig';

export function ProtectedRoute({ page, children }) {
  const { currentUser, selectedUniversityId, navigateToPath, showToast } = useApp();
  const authorized = Boolean(currentUser) && hasRoleAccess(page, currentUser);

  useEffect(() => {
    if (!currentUser) {
      const targetPath = getPathForRoute(page, selectedUniversityId);
      const label = getRouteLabel(page);
      navigateToPath('/login', {
        replace: true,
        redirectTo: targetPath,
        authNotice: `Please sign in to access ${label}.`,
      });
      return;
    }

    if (!hasRoleAccess(page, currentUser)) {
      showToast('Access denied. Admin role is required.');
      navigateToPath('/', { replace: true });
    }
  }, [currentUser, page, selectedUniversityId, navigateToPath, showToast]);

  if (!authorized) {
    return null;
  }

  return children;
}

export function GuestOnlyRoute({ children }) {
  const { currentUser, redirectTarget, navigateToPath } = useApp();

  useEffect(() => {
    if (currentUser) {
      navigateToPath(redirectTarget || '/', { replace: true });
    }
  }, [currentUser, redirectTarget, navigateToPath]);

  if (currentUser) {
    return null;
  }

  return children;
}
