import { useCallback, useState } from 'react';
import { Upload, FileWarning } from 'lucide-react';
import { useTorrent } from '../hooks/useTorrent';

export function FileUpload() {
  const [isDragging, setIsDragging] = useState(false);
  const { parseTorrentFile, loading } = useTorrent();

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
    async (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);

      const files = Array.from(e.dataTransfer.files);
      const torrentFile = files.find((f) => f.name.endsWith('.torrent'));

      if (torrentFile) {
        try {
          await parseTorrentFile(torrentFile);
        } catch {
          // Error is handled in store
        }
      }
    },
    [parseTorrentFile]
  );

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        try {
          await parseTorrentFile(file);
        } catch {
          // Error is handled in store
        }
      }
      e.target.value = '';
    },
    [parseTorrentFile]
  );

  return (
    <div
      className={`relative border-2 border-dashed rounded-xl p-8 text-center transition-all duration-300 cursor-pointer
        ${isDragging
          ? 'border-accent bg-accent/10 scale-[1.02]'
          : 'border-border hover:border-accent/50 hover:bg-background-light/50'
        }
        ${loading ? 'opacity-60 pointer-events-none' : ''}
      `}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onClick={() => document.getElementById('file-input')?.click()}
    >
      <input
        id="file-input"
        type="file"
        accept=".torrent"
        className="hidden"
        onChange={handleFileChange}
        disabled={loading}
      />

      <div className="flex flex-col items-center gap-4">
        <div
          className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300
            ${isDragging ? 'bg-accent/20 text-accent' : 'bg-background-light text-muted'}
          `}
        >
          {isDragging ? (
            <Upload className="w-8 h-8 animate-bounce" />
          ) : (
            <FileWarning className="w-8 h-8" />
          )}
        </div>

        <div>
          <p className="text-lg font-semibold text-white mb-1">
            {isDragging ? '释放以上传' : '拖拽 .torrent 文件到此处'}
          </p>
          <p className="text-sm text-muted">
            或 <span className="text-accent hover:text-accent-hover transition-colors">点击选择文件</span>
          </p>
        </div>

        <p className="text-xs text-muted-dark">仅支持 .torrent 格式，最大 10MB</p>
      </div>
    </div>
  );
}
