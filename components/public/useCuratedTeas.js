'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { normalizeCuratedSelections } from './curatedSelection';
import { loadPublicCatalog } from './publicCatalog';

export default function useCuratedTeas(enabled = true) {
  const [state, setState] = useState({ status: 'loading', entries: [] });
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    async function load() {
      try {
        let data = null;
        try { data = (await loadPublicCatalog()).curated; } catch { /* fall through to the direct read */ }
        if (!Array.isArray(data)) {
          const result = await createClient().rpc('list_public_curated_teas');
          if (result.error) throw result.error;
          data = result.data;
        }
        if (active) setState({ status: 'ready', entries: normalizeCuratedSelections(data) });
      } catch {
        if (active) setState({ status: 'unavailable', entries: [] });
      }
    }
    load();
    return () => { active = false; };
  }, [enabled]);
  return state;
}
