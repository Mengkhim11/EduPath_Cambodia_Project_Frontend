import React, { useState } from 'react';
import { Bookmark } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { Button } from './Button';
import { Skeleton, Spinner } from './Loading';

export function FavoriteButton({ type, item, showLabel = false }) {
  const { favoritesLoading, isFavorite, toggleFavorite } = useApp();
  const [saving, setSaving] = useState(false);
  const saved = isFavorite(type, item.id);
  const label = (saved ? 'Remove from saved' : 'Save') + ' ' + (item.name || item.title);

  async function toggle(event) {
    event.stopPropagation();
    if (saving || favoritesLoading) return;
    setSaving(true);
    try {
      await toggleFavorite(type, item.id);
    } finally {
      setSaving(false);
    }
  }

  if (showLabel) return <Button
    label={saved ? 'Saved to Favorites' : 'Save university'}
    busyLabel={favoritesLoading ? 'Checking favorites…' : saving && (saved ? 'Removing…' : 'Saving…')}
    style={saved ? 'Primary' : 'Secondary'}
    className="w-full sm:w-auto px-6 py-3 text-[14px]"
    onClick={toggle}
  />;

  const style = type === 'majors'
    ? 'right-2.5 top-2.5 size-11 rounded-10 hover:bg-brand-light'
    : 'right-3 top-3 size-9 rounded-full bg-white/90 shadow backdrop-blur-sm enabled:hover:scale-110';
  return <button type="button" onClick={toggle} title={favoritesLoading ? 'Loading saved items' : label}
    aria-label={favoritesLoading ? 'Loading saved items' : label} aria-pressed={saved}
    disabled={favoritesLoading || saving} aria-busy={favoritesLoading || saving}
    className={'absolute grid place-items-center text-slate-600 focus-visible:outline-brand-blue disabled:cursor-wait ' + style}>
    {favoritesLoading ? <Skeleton className="size-4" /> : saving ? <Spinner className="size-4 text-brand-blue" />
      : <Bookmark aria-hidden="true" className={'size-[18px] ' + (saved ? 'fill-current text-brand-blue' : '')} />}
  </button>;
}
