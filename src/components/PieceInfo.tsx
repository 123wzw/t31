import { useState } from 'react';
import { Puzzle, ChevronDown, ChevronUp, Copy, Check } from 'lucide-react';
import { useTorrent } from '../hooks/useTorrent';
import { formatFileSize, copyToClipboard } from '../utils/format';

export function PieceInfo() {
  const { torrentData } = useTorrent();
  const [showAllPieces, setShowAllPieces] = useState(false);
  const [copiedPiece, setCopiedPiece] = useState<number | null>(null);

  const handleCopyPiece = async (hash: string, index: number) => {
    try {
      await copyToClipboard(hash);
      setCopiedPiece(index);
      setTimeout(() => setCopiedPiece(null), 2000);
    } catch {
      // Ignore copy errors
    }
  };

  if (!torrentData) {
    return null;
  }

  if (torrentData.pieces.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted">
        <Puzzle className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">暂无分片信息</p>
        <p className="text-xs text-muted-dark mt-1">磁力链接暂不包含分片数据</p>
      </div>
    );
  }

  const displayedPieces = showAllPieces
    ? torrentData.pieces
    : torrentData.pieces.slice(0, 10);

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div className="flex items-center gap-2">
          <Puzzle className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-white">
            分片信息 ({torrentData.pieceCount} 片)
          </span>
        </div>
        <div className="flex items-center gap-3 text-xs text-muted">
          <span>分片大小: {formatFileSize(torrentData.pieceSize)}</span>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2 px-3">
        {displayedPieces.map((piece, index) => (
          <div
            key={index}
            className="group relative flex items-center gap-2 p-2 rounded-lg bg-background-light/50 hover:bg-background-light transition-all animate-fade-in"
            style={{ animationDelay: `${index * 20}ms` }}
          >
            <span className="text-xs text-muted font-mono flex-shrink-0 w-8">
              #{index + 1}
            </span>
            <span
              className="text-xs font-mono text-white truncate flex-1"
              title={piece}
            >
              {piece.slice(0, 8)}...
            </span>
            <button
              onClick={() => handleCopyPiece(piece, index)}
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-border flex-shrink-0"
              title="复制哈希"
            >
              {copiedPiece === index ? (
                <Check className="w-3 h-3 text-success" />
              ) : (
                <Copy className="w-3 h-3 text-muted" />
              )}
            </button>
          </div>
        ))}
      </div>

      {torrentData.pieces.length > 10 && (
        <div className="px-3">
          <button
            onClick={() => setShowAllPieces(!showAllPieces)}
            className="w-full flex items-center justify-center gap-2 py-2 text-sm text-muted hover:text-accent transition-colors rounded-lg hover:bg-background-light/50"
          >
            {showAllPieces ? (
              <>
                <ChevronUp className="w-4 h-4" />
                收起
              </>
            ) : (
              <>
                <ChevronDown className="w-4 h-4" />
                查看全部 {torrentData.pieces.length} 个分片
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
