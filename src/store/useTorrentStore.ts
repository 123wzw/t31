import { create } from 'zustand';
import type { TorrentInfo, ActiveTab } from '../../shared/torrent';

interface TorrentState {
  loading: boolean;
  error: string | null;
  torrentData: TorrentInfo | null;
  expandedFolders: Set<string>;
  activeTab: ActiveTab;
  isDhtLookup: boolean;
  dhtFailed: boolean;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setTorrentData: (data: TorrentInfo | null) => void;
  toggleFolder: (path: string) => void;
  setActiveTab: (tab: ActiveTab) => void;
  setIsDhtLookup: (isDht: boolean) => void;
  setDhtFailed: (failed: boolean) => void;
  clear: () => void;
}

export const useTorrentStore = create<TorrentState>((set) => ({
  loading: false,
  error: null,
  torrentData: null,
  expandedFolders: new Set<string>(),
  activeTab: 'files',
  isDhtLookup: false,
  dhtFailed: false,

  setLoading: (loading) => set({ loading }),
  setError: (error) => set({ error }),
  setTorrentData: (data) => set({ torrentData: data, expandedFolders: new Set<string>(), dhtFailed: false }),

  toggleFolder: (path) =>
    set((state) => {
      const newExpanded = new Set(state.expandedFolders);
      if (newExpanded.has(path)) {
        newExpanded.delete(path);
      } else {
        newExpanded.add(path);
      }
      return { expandedFolders: newExpanded };
    }),

  setActiveTab: (tab) => set({ activeTab: tab }),

  setIsDhtLookup: (isDht) => set({ isDhtLookup: isDht }),

  setDhtFailed: (failed) => set({ dhtFailed: failed }),

  clear: () =>
    set({
      torrentData: null,
      error: null,
      expandedFolders: new Set<string>(),
      activeTab: 'files',
      isDhtLookup: false,
      dhtFailed: false,
    }),
}));
