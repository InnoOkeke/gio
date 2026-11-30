import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react';
import type { SeasonId } from '../../logo/seasonal.js';
import {
  emptySeasonal,
  readSeasonal,
  recordSeasonalSolve,
  seasonIdFromChallengeId,
  setWornOutfit,
  writeSeasonal,
  type SeasonalStore,
} from '../seasonal/state';

export interface OutfitContextValue {
  store: SeasonalStore;
  worn: SeasonId | null;
  unlocked: readonly SeasonId[];
  wear: (id: SeasonId | null) => void;
  recordSolve: (challengeId: string, today: string) => { season: SeasonId | null; newlyUnlocked: boolean };
}

const DEFAULT_OUTFIT: OutfitContextValue = {
  store: emptySeasonal(),
  worn: null,
  unlocked: [],
  wear: () => {},
  recordSolve: () => ({ season: null, newlyUnlocked: false }),
};

const OutfitContext = createContext<OutfitContextValue>(DEFAULT_OUTFIT);

/** Holds Gio's unlocked seasonal outfits and currently worn outfit across all routes. */
export function OutfitProvider({ children }: { children: ReactNode }) {
  const [store, setStore] = useState<SeasonalStore>(() => readSeasonal());
  const storeRef = useRef(store);
  storeRef.current = store;

  const wear = useCallback((id: SeasonId | null) => {
    const next = setWornOutfit(storeRef.current, id);
    storeRef.current = next;
    writeSeasonal(next);
    setStore(next);
  }, []);

  const recordSolve = useCallback((challengeId: string, today: string) => {
    const season = seasonIdFromChallengeId(challengeId);
    if (!season) return { season: null, newlyUnlocked: false };
    const res = recordSeasonalSolve(storeRef.current, challengeId, season, today);
    storeRef.current = res.store;
    writeSeasonal(res.store);
    setStore(res.store);
    return { season, newlyUnlocked: res.newlyUnlocked };
  }, []);

  return (
    <OutfitContext.Provider value={{ store, worn: store.worn, unlocked: store.unlocked, wear, recordSolve }}>
      {children}
    </OutfitContext.Provider>
  );
}

export function useOutfit(): OutfitContextValue {
  return useContext(OutfitContext);
}
