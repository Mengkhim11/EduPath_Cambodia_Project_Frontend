import React, { useState, useRef, useEffect } from 'react';
import { Bookmark, ChevronDown, LogOut, ShieldCheck, Sparkles } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button } from './Button';
import { GoogleLogoIcon } from './GmailOAuthButton';

function getInitials(name, email) {
  const source = (name || email || 'U').trim();
  const parts = source.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

function formatUserRole(role) {
  if (!role) return 'Student';
  return role.charAt(0).toUpperCase() + role.slice(1);
}

function UserAvatar({ user, size = 'md' }) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [user?.profile_image]);

  const sizeClasses =
    size === 'lg'
      ? 'size-10 text-[13px]'
      : 'size-8 text-[12px]';

  const hasImage = Boolean(user?.profile_image && !imgFailed);

  return (
    <div
      className={`relative ${sizeClasses} rounded-full overflow-hidden shrink-0 flex items-center justify-center font-bold tracking-tight select-none ring-2 ring-white shadow-sm ${
        hasImage
          ? 'bg-[#eaf7ff]'
          : 'bg-gradient-to-br from-[#006cf9] via-[#0088e6] to-[#00a3b3] text-white'
      }`}
    >
      {hasImage ? (
        <img
          src={user.profile_image}
          alt={user.name || user.email || 'User avatar'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span>{getInitials(user?.name, user?.email)}</span>
      )}
    </div>
  );
}

export function Navigation() {
  const {
    currentPage,
    navigateTo,
    totalFavoritesCount,
    openModal,
    currentUser,
    logout,
  } = useApp();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const userMenuRef = useRef(null);

  useEffect(() => {
    const handleOutsideClick = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setUserMenuOpen(false);
      }
    };
    const handleEscape = (event) => {
      if (event.key === 'Escape') {
        setUserMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, []);

  const isAdmin = String(currentUser?.role || '').toLowerCase() === 'admin';

  const navLinks = [
    { id: 'home', label: 'Home' },
    { id: 'universities', label: 'Universities' },
    { id: 'majors', label: 'Majors' },
    { id: 'scholarships', label: 'Scholarships' },
    { id: 'events', label: 'Events' },
    { id: 'guidance', label: 'AI Guidance' },
    ...(isAdmin ? [{ id: 'admin', label: 'Dashboard' }] : []),
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-[#e2ebf3] shadow-hero transition-all">
      <div className="max-w-[1440px] mx-auto px-6 sm:px-12 lg:px-16 h-[72px] flex items-center justify-between gap-6">
        {/* Brand */}
        <div
          onClick={() => navigateTo('home')}
          className="cursor-pointer flex items-center gap-3 shrink-0"
        >
          <img
            src="/assets/edupath-logo.png"
            alt="EduPath Cambodia Logo"
            className="h-[46px] w-auto object-contain"
          />
        </div>

        {/* Desktop Primary Navigation */}
        <nav className="hidden md:flex items-center gap-6 lg:gap-8 flex-1 justify-center">
          {navLinks.map((link) => {
            const isActive =
              currentPage === link.id ||
              (link.id === 'universities' && currentPage === 'university-detail');
            return (
              <button
                key={link.id}
                onClick={() => navigateTo(link.id)}
                className={`text-[14px] font-semibold transition-colors duration-150 relative py-1 cursor-pointer ${
                  isActive ? 'text-[#006cf9]' : 'text-[#637b97] hover:text-[#071b38]'
                }`}
              >
                {link.label}
                {isActive && (
                  <span className="absolute bottom-[-14px] left-0 right-0 h-[2.5px] bg-[#006cf9] rounded-full" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Account actions */}
        <div className="hidden sm:flex items-center gap-3 shrink-0">
          {/* Favorites Button */}
          <button
            type="button"
            onClick={() => navigateTo('favorites')}
            title="Saved Favorites"
            className="relative p-2.5 rounded-full hover:bg-slate-100 transition-colors text-[#071b38] flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006cf9]/25"
          >
            <img src="/assets/nav-favorites.svg" alt="Favorites" className="size-5" />
            {totalFavoritesCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#006cf9] text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center shadow-sm">
                {totalFavoritesCount}
              </span>
            )}
          </button>

          {/* Search Trigger */}
          <button
            type="button"
            onClick={() => openModal('search-modal')}
            title="Search"
            className="p-2.5 rounded-full border border-[#e2ebf3] hover:bg-slate-50 transition-colors text-[#637b97] flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#006cf9]/25"
          >
            <img src="/assets/icon-search.svg" alt="Search" className="size-4" />
          </button>

          {/* Auth buttons or Signed-in User Menu */}
          {currentUser ? (
            <div className="relative" ref={userMenuRef}>
              <button
                type="button"
                aria-haspopup="menu"
                aria-expanded={userMenuOpen}
                onClick={() => setUserMenuOpen((prev) => !prev)}
                className={`group flex items-center gap-2.5 pl-1.5 pr-3 py-1 rounded-full border transition-all duration-200 cursor-pointer focus:outline-none focus-visible:ring-4 focus-visible:ring-[#006cf9]/15 focus-visible:border-[#006cf9] ${
                  userMenuOpen
                    ? 'bg-[#f4f9ff] border-[#006cf9]/50 ring-4 ring-[#006cf9]/10 shadow-sm'
                    : 'bg-white border-[#dce6f0] shadow-[0_1px_2px_rgba(7,27,56,0.05)] hover:border-[#9cc5fb] hover:bg-[#fafdff] hover:shadow-[0_4px_12px_rgba(0,108,249,0.10)]'
                }`}
              >
                <UserAvatar user={currentUser} size="md" />

                <div className="flex flex-col items-start min-w-0 max-w-[132px] pr-0.5 text-left">
                  <span className="text-[13.5px] font-semibold text-[#071b38] leading-tight truncate w-full">
                    {currentUser.name || currentUser.email}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#637b97] leading-tight mt-0.5">
                    {currentUser.provider === 'google' ? (
                      <>
                        <GoogleLogoIcon className="size-2.5 shrink-0" />
                        <span>Google</span>
                      </>
                    ) : (
                      <span>{formatUserRole(currentUser.role)}</span>
                    )}
                  </span>
                </div>

                <ChevronDown
                  className={`size-4 shrink-0 transition-transform duration-200 ${
                    userMenuOpen
                      ? 'rotate-180 text-[#006cf9]'
                      : 'text-[#637b97] group-hover:text-[#071b38]'
                  }`}
                />
              </button>

              {userMenuOpen && (
                <div
                  role="menu"
                  className="absolute right-0 mt-2.5 w-72 bg-white rounded-16 border border-[#dce6f0] shadow-dropdown overflow-hidden z-50"
                >
                  <div className="px-4 py-3.5 bg-gradient-to-br from-[#f8fbfe] to-[#eef6ff]/80 border-b border-[#e2ebf3]">
                    <div className="flex items-center gap-3">
                      <UserAvatar user={currentUser} size="lg" />
                      <div className="min-w-0 flex-1">
                        <p className="text-[14px] font-bold text-[#071b38] truncate">
                          {currentUser.name || 'EduPath Student'}
                        </p>
                        <p className="text-[12px] text-[#637b97] truncate">{currentUser.email}</p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#eaf7ff] text-[#006cf9] text-[11px] font-semibold">
                        {formatUserRole(currentUser.role)}
                      </span>
                      {currentUser.provider === 'google' && (
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-white border border-[#dce6f0] text-[#071b38] text-[11px] font-semibold">
                          <GoogleLogoIcon className="size-3" />
                          <span>Google Connected</span>
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="p-1.5 flex flex-col gap-0.5">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigateTo('favorites');
                      }}
                      className="w-full px-2.5 py-2 rounded-10 text-left text-[13.5px] font-medium text-[#071b38] hover:bg-[#f8fbfe] flex items-center justify-between gap-2.5 cursor-pointer transition-colors"
                    >
                      <span className="flex items-center gap-2.5">
                        <span className="size-7 rounded-8 bg-[#eaf7ff] text-[#006cf9] flex items-center justify-center shrink-0">
                          <Bookmark className="size-3.5" />
                        </span>
                        <span>Saved Shortlist</span>
                      </span>
                      {totalFavoritesCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-[#eaf7ff] text-[#006cf9] text-[11px] font-bold">
                          {totalFavoritesCount}
                        </span>
                      )}
                    </button>

                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        navigateTo('guidance');
                      }}
                      className="w-full px-2.5 py-2 rounded-10 text-left text-[13.5px] font-medium text-[#071b38] hover:bg-[#f8fbfe] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <span className="size-7 rounded-8 bg-[#ddf8f8] text-[#00a3b3] flex items-center justify-center shrink-0">
                        <Sparkles className="size-3.5" />
                      </span>
                      <span>AI Career Guidance</span>
                    </button>

                    {currentUser.role === 'admin' && (
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setUserMenuOpen(false);
                          navigateTo('admin');
                        }}
                        className="w-full px-2.5 py-2 rounded-10 text-left text-[13.5px] font-medium text-[#071b38] hover:bg-[#f8fbfe] flex items-center gap-2.5 cursor-pointer transition-colors"
                      >
                        <span className="size-7 rounded-8 bg-slate-100 text-[#071b38] flex items-center justify-center shrink-0">
                          <ShieldCheck className="size-3.5" />
                        </span>
                        <span>Admin Dashboard</span>
                      </button>
                    )}
                  </div>

                  <div className="p-1.5 border-t border-[#e2ebf3]">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setUserMenuOpen(false);
                        logout();
                      }}
                      className="w-full px-2.5 py-2 rounded-10 text-left text-[13.5px] font-semibold text-red-600 hover:bg-red-50 flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <span className="size-7 rounded-8 bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                        <LogOut className="size-3.5" />
                      </span>
                      <span>Sign Out</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <>
              <Button
                label="Log in"
                style="Secondary"
                className="h-[40px] px-4 text-[14px]"
                onClick={() => navigateTo('login')}
              />
              <Button
                label="Sign Up"
                style="Primary"
                className="h-[40px] px-4 text-[14px]"
                onClick={() => navigateTo('signup')}
              />
            </>
          )}
        </div>

        {/* Mobile Hamburger */}
        <div className="flex sm:hidden items-center gap-2">
          <button
            onClick={() => navigateTo('favorites')}
            className="relative p-2 rounded-full text-[#071b38]"
          >
            <img src="/assets/nav-favorites.svg" alt="Favorites" className="size-5" />
            {totalFavoritesCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-[#006cf9] text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                {totalFavoritesCount}
              </span>
            )}
          </button>
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="p-2 text-[#071b38] focus:outline-none"
            aria-label="Toggle menu"
          >
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              {mobileMenuOpen ? (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              ) : (
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M4 6h16M4 12h16M4 18h16"
                />
              )}
            </svg>
          </button>
        </div>
      </div>

      {/* Mobile dropdown */}
      {mobileMenuOpen && (
        <div className="sm:hidden border-t border-[#e2ebf3] bg-white px-6 py-4 flex flex-col gap-3 shadow-dropdown">
          {navLinks.map((link) => (
            <button
              key={link.id}
              onClick={() => {
                navigateTo(link.id);
                setMobileMenuOpen(false);
              }}
              className={`text-left py-2 font-semibold text-[15px] ${
                currentPage === link.id ? 'text-[#006cf9]' : 'text-[#637b97]'
              }`}
            >
              {link.label}
            </button>
          ))}
          {currentUser ? (
            <div className="mt-1 p-3 rounded-14 bg-[#f8fbfe] border border-[#e2ebf3] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <UserAvatar user={currentUser} size="md" />
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[14px] font-bold text-[#071b38] truncate">
                      {currentUser.name || 'EduPath Student'}
                    </p>
                    {currentUser.provider === 'google' && (
                      <GoogleLogoIcon className="size-3.5 shrink-0" />
                    )}
                  </div>
                  <p className="text-[12px] text-[#637b97] truncate">{currentUser.email}</p>
                </div>
              </div>
              <Button
                label="Sign Out"
                style="Secondary"
                className="py-2 px-3.5 text-[13px] text-red-600 border-red-200"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
              />
            </div>
          ) : (
            <div className="pt-3 border-t border-slate-100 flex gap-2">
              <Button
                label="Log in"
                style="Secondary"
                className="flex-1 py-2 text-[14px]"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigateTo('login');
                }}
              />
              <Button
                label="Sign Up"
                style="Primary"
                className="flex-1 py-2 text-[14px]"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigateTo('signup');
                }}
              />
            </div>
          )}
        </div>
      )}
    </header>
  );
}
