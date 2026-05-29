import { useState } from 'react';
import { Copy, Check, Info, Calendar, Hash, User, MessageSquare } from 'lucide-react';
import { useTorrent } from '../hooks/useTorrent';
import { formatFileSize, formatDate, truncateHash, copyToClipboard } from '../utils/format';

export function TorrentInfo() {
  const { torrentData } = useTorrent();
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const handleCopy = async (text: string, field: string) => {
    try {
      await copyToClipboard(text);
      setCopiedField(field);
      setTimeout(() => setCopiedField(null), 2000);
    } catch {
      // Ignore copy errors
    }
  };

  if (!torrentData) {
    return null;
  }

  const infoItems = [
    {
      icon: <Info className="w-4 h-4" />,
      label: '种子名称',
      value: torrentData.name,
      copyable: false,
    },
    {
      icon: <Hash className="w-4 h-4" />,
      label: 'Info Hash',
      value: torrentData.infoHash,
      displayValue: truncateHash(torrentData.infoHash),
      copyable: true,
      field: 'infoHash',
    },
    {
      icon: <Hash className="w-4 h-4" />,
      label: '总大小',
      value: formatFileSize(torrentData.size),
      copyable: false,
    },
    {
      icon: <Hash className="w-4 h-4" />,
      label: '分片大小',
      value: formatFileSize(torrentData.pieceSize),
      copyable: false,
    },
    {
      icon: <Hash className="w-4 h-4" />,
      label: '分片数量',
      value: torrentData.pieceCount.toString(),
      copyable: false,
    },
    {
      icon: <Calendar className="w-4 h-4" />,
      label: '创建时间',
      value: formatDate(torrentData.created),
      copyable: false,
    },
    {
      icon: <User className="w-4 h-4" />,
      label: '创建者',
      value: torrentData.createdBy || 'Unknown',
      copyable: false,
    },
    {
      icon: <MessageSquare className="w-4 h-4" />,
      label: '备注',
      value: torrentData.comment || 'None',
      copyable: false,
    },
  ].filter((item) => item.value !== undefined && item.value !== 'Unknown');

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-2 px-3 py-2 border-b border-border">
        <Info className="w-4 h-4 text-accent" />
        <span className="text-sm font-medium text-white">基本信息</span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 px-3">
        {infoItems.map((item) => (
          <div
            key={item.label}
            className="group flex items-start gap-3 p-3 rounded-lg bg-background-light/50 hover:bg-background-light transition-colors"
          >
            <div className="mt-0.5 text-muted">{item.icon}</div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted mb-0.5">{item.label}</p>
              <p
                className={`text-sm text-white break-all ${
                  item.copyable ? 'font-mono' : ''
                }`}
                title={item.value}
              >
                {item.displayValue || item.value}
              </p>
            </div>
            {item.copyable && (
              <button
                onClick={() => handleCopy(item.value, item.field!)}
                className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-border"
                title="复制"
              >
                {copiedField === item.field ? (
                  <Check className="w-4 h-4 text-success" />
                ) : (
                  <Copy className="w-4 h-4 text-muted" />
                )}
              </button>
            )}
          </div>
        ))}
      </div>

      {torrentData.magnetURI && (
        <div className="px-3">
          <div className="flex items-start gap-3 p-3 rounded-lg bg-accent/5 border border-accent/20">
            <div className="mt-0.5">
              <Hash className="w-4 h-4 text-accent" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs text-muted mb-1">磁力链接</p>
              <p className="text-xs font-mono text-accent break-all">
                {truncateHash(torrentData.magnetURI, 20, 20)}
              </p>
            </div>
            <button
              onClick={() => handleCopy(torrentData.magnetURI!, 'magnet')}
              className="p-1.5 rounded-lg bg-accent/10 hover:bg-accent/20 transition-colors"
              title="复制磁力链接"
            >
              {copiedField === 'magnet' ? (
                <Check className="w-4 h-4 text-success" />
              ) : (
                <Copy className="w-4 h-4 text-accent" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
