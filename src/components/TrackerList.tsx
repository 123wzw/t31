import { Globe, Server } from 'lucide-react';
import { useTorrent } from '../hooks/useTorrent';
import type { TrackerInfo } from '../../shared/torrent';

function getTrackerBadgeColor(type: TrackerInfo['type']): string {
  switch (type) {
    case 'udp':
      return 'bg-purple-500/20 text-purple-400 border-purple-500/30';
    case 'https':
      return 'bg-green-500/20 text-green-400 border-green-500/30';
    case 'wss':
      return 'bg-blue-500/20 text-blue-400 border-blue-500/30';
    case 'http':
    default:
      return 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30';
  }
}

export function TrackerList() {
  const { torrentData } = useTorrent();

  if (!torrentData) {
    return null;
  }

  if (torrentData.trackers.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted">
        <Server className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">暂无 Tracker 信息</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div className="flex items-center gap-2">
          <Globe className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-white">
            Tracker 列表 ({torrentData.trackers.length})
          </span>
        </div>
      </div>

      <div className="space-y-2 px-3 max-h-[400px] overflow-y-auto scrollbar-thin">
        {torrentData.trackers.map((tracker, index) => (
          <div
            key={`${tracker.url}-${index}`}
            className="group flex items-center gap-3 p-3 rounded-lg bg-background-light/50 hover:bg-background-light transition-all duration-200 animate-fade-in"
            style={{ animationDelay: `${index * 30}ms` }}
          >
            <div className="flex-shrink-0">
              <Server className="w-4 h-4 text-muted" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="text-sm font-mono text-white truncate" title={tracker.url}>
                {tracker.url}
              </p>
            </div>

            <span
              className={`flex-shrink-0 px-2 py-0.5 text-xs font-medium rounded border ${getTrackerBadgeColor(
                tracker.type
              )}`}
            >
              {tracker.type.toUpperCase()}
            </span>
          </div>
        ))}
      </div>

      {torrentData.webSeeds && torrentData.webSeeds.length > 0 && (
        <div className="px-3 pt-3 border-t border-border">
          <p className="text-xs text-muted mb-2">Web Seeds ({torrentData.webSeeds.length})</p>
          <div className="space-y-2">
            {torrentData.webSeeds.map((seed, index) => (
              <div
                key={`${seed}-${index}`}
                className="flex items-center gap-2 p-2 rounded bg-background-light/30"
              >
                <Globe className="w-3 h-3 text-muted flex-shrink-0" />
                <span className="text-xs font-mono text-muted truncate" title={seed}>
                  {seed}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
