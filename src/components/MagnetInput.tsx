import { useState } from 'react';
import { Link, Loader2 } from 'lucide-react';
import { useTorrent } from '../hooks/useTorrent';

export function MagnetInput() {
  const [magnet, setMagnet] = useState('');
  const { parseMagnetLink, loading, isDhtLookup } = useTorrent();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!magnet.trim() || loading) return;

    try {
      await parseMagnetLink(magnet.trim());
    } catch {
      // Error is handled in store
    }
  };

  const isValidMagnet = magnet.startsWith('magnet:?');
  const isDisabled = !isValidMagnet || loading;

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <label className="block text-sm font-medium text-muted">
        或输入磁力链接
      </label>

      <div className="flex gap-3">
        <div className="relative flex-1">
          <Link className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted" />
          <input
            type="text"
            value={magnet}
            onChange={(e) => setMagnet(e.target.value)}
            placeholder="magnet:?xt=urn:btih:..."
            className="input-field pl-10 font-mono text-sm"
            disabled={loading}
          />
        </div>

        <button
          type="submit"
          disabled={isDisabled}
          className="btn-primary min-w-[120px] flex items-center justify-center gap-2"
        >
          {loading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {isDhtLookup ? '查询DHT' : '解析中'}
            </>
          ) : (
            '解析'
          )}
        </button>
      </div>

      {magnet && !isValidMagnet && (
        <p className="text-xs text-error">
          无效的磁力链接格式，请确保以 magnet:? 开头
        </p>
      )}

      {isDhtLookup && (
        <p className="text-xs text-accent flex items-center gap-1.5">
          <Loader2 className="w-3 h-3 animate-spin" />
          正在连接 DHT 网络获取元数据，可能需要 30 秒...
        </p>
      )}
    </form>
  );
}
