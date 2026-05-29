import { useTorrentStore } from '../store/useTorrentStore';
import type { ParseResponse } from '../../shared/torrent';

export function useTorrent() {
  const {
    loading,
    error,
    torrentData,
    expandedFolders,
    activeTab,
    isDhtLookup,
    dhtFailed,
    setLoading,
    setError,
    setTorrentData,
    toggleFolder,
    setActiveTab,
    setIsDhtLookup,
    setDhtFailed,
    clear,
  } = useTorrentStore();

  const parseTorrentFile = async (file: File) => {
    setLoading(true);
    setError(null);
    setIsDhtLookup(false);
    setDhtFailed(false);

    try {
      const formData = new FormData();
      formData.append('torrent', file);

      const response = await fetch('/api/torrent/parse-file', {
        method: 'POST',
        body: formData,
      });

      const result: ParseResponse = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Failed to parse torrent file');
      }

      setTorrentData(result.data);
      return result.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse torrent file';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
      setIsDhtLookup(false);
    }
  };

  const parseMagnetLink = async (magnet: string) => {
    setLoading(true);
    setError(null);
    setIsDhtLookup(true);
    setDhtFailed(false);

    try {
      const response = await fetch('/api/torrent/parse-magnet', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ magnet }),
      });

      const result: ParseResponse = await response.json();

      if (!result.success || !result.data) {
        throw new Error(result.error || 'Failed to parse magnet link');
      }

      setTorrentData(result.data);
      setDhtFailed(!!result.data.dhtFailed);
      return result.data;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to parse magnet link';
      setError(message);
      throw err;
    } finally {
      setLoading(false);
      setIsDhtLookup(false);
    }
  };

  return {
    loading,
    error,
    torrentData,
    expandedFolders,
    activeTab,
    isDhtLookup,
    dhtFailed,
    parseTorrentFile,
    parseMagnetLink,
    toggleFolder,
    setActiveTab,
    clear,
  };
}
