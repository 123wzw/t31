import { FileWarning, HardDrive, Globe, Puzzle, X, Loader2, AlertCircle } from 'lucide-react';
import { FileUpload } from '../components/FileUpload';
import { MagnetInput } from '../components/MagnetInput';
import { TorrentInfo } from '../components/TorrentInfo';
import { FileTree } from '../components/FileTree';
import { TrackerList } from '../components/TrackerList';
import { PieceInfo } from '../components/PieceInfo';
import { useTorrent } from '../hooks/useTorrent';
import type { ActiveTab } from '../../shared/torrent';

const tabs: { id: ActiveTab; label: string; icon: React.ReactNode }[] = [
  { id: 'files', label: '文件列表', icon: <HardDrive className="w-4 h-4" /> },
  { id: 'trackers', label: 'Tracker', icon: <Globe className="w-4 h-4" /> },
  { id: 'pieces', label: '分片信息', icon: <Puzzle className="w-4 h-4" /> },
];

export function Home() {
  const { loading, error, torrentData, activeTab, setActiveTab, clear } = useTorrent();

  return (
    <div className="relative z-10 min-h-screen">
      <header className="border-b border-border/50 backdrop-blur-sm bg-background/30 sticky top-0 z-20">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center">
                <FileWarning className="w-5 h-5 text-accent" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-white">种子元数据解析工具</h1>
                <p className="text-xs text-muted">快速解析并预览 .torrent 文件或磁力链接</p>
              </div>
            </div>

            {torrentData && (
              <button
                onClick={clear}
                className="btn-secondary flex items-center gap-2 text-sm py-2 px-4"
              >
                <X className="w-4 h-4" />
                清除
              </button>
            )}
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {error && (
          <div className="mb-6 p-4 rounded-xl bg-error/10 border border-error/30 text-error flex items-center gap-3 animate-slide-down">
            <AlertCircle className="w-5 h-5 flex-shrink-0" />
            <span className="text-sm">{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-6">
            <div className="glass-card p-6 animate-fade-in">
              <FileUpload />
            </div>

            <div className="glass-card p-6 animate-fade-in" style={{ animationDelay: '100ms' }}>
              <MagnetInput />
            </div>

            {loading && (
              <div className="glass-card p-8 flex flex-col items-center justify-center animate-fade-in">
                <Loader2 className="w-10 h-10 text-accent animate-spin mb-3" />
                <p className="text-sm text-muted">正在解析种子信息...</p>
              </div>
            )}
          </div>

          <div className="lg:col-span-8">
            {torrentData ? (
              <div className="glass-card overflow-hidden animate-fade-in">
                <div className="p-4 border-b border-border">
                  <TorrentInfo />
                </div>

                <div className="border-b border-border">
                  <div className="flex gap-1 p-2">
                    {tabs.map((tab) => (
                      <button
                        key={tab.id}
                        onClick={() => setActiveTab(tab.id)}
                        className={`tab-btn flex items-center gap-2 ${
                          activeTab === tab.id ? 'active' : ''
                        }`}
                      >
                        {tab.icon}
                        {tab.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="p-4">
                  {activeTab === 'files' && <FileTree />}
                  {activeTab === 'trackers' && <TrackerList />}
                  {activeTab === 'pieces' && <PieceInfo />}
                </div>
              </div>
            ) : (
              !loading && (
                <div className="glass-card p-12 flex flex-col items-center justify-center text-center animate-fade-in" style={{ animationDelay: '200ms' }}>
                  <div className="w-20 h-20 rounded-2xl bg-background-light flex items-center justify-center mb-6">
                    <FileWarning className="w-10 h-10 text-muted" />
                  </div>
                  <h2 className="text-xl font-semibold text-white mb-2">
                    解析种子元数据
                  </h2>
                  <p className="text-sm text-muted max-w-md mb-4">
                    上传 .torrent 文件或输入磁力链接，即可快速查看种子的文件列表、大小、Tracker 地址等核心元数据信息
                  </p>
                  <div className="flex flex-wrap gap-3 justify-center">
                    <span className="px-3 py-1.5 rounded-full bg-background-light text-xs text-muted">
                      无需下载
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-background-light text-xs text-muted">
                      保护隐私
                    </span>
                    <span className="px-3 py-1.5 rounded-full bg-background-light text-xs text-muted">
                      本地解析
                    </span>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      </main>

      <footer className="border-t border-border/50 mt-12">
        <div className="container mx-auto px-6 py-4 text-center">
          <p className="text-xs text-muted-dark">
            本工具仅用于解析和预览种子元数据，不提供任何下载功能
          </p>
        </div>
      </footer>
    </div>
  );
}
