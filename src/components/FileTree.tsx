import { ChevronRight, Folder, File, HardDrive, Loader2, AlertTriangle } from 'lucide-react';
import { useTorrent } from '../hooks/useTorrent';
import { buildFileTree, formatFileSize, type TreeNode } from '../utils/format';

interface TreeNodeProps {
  node: TreeNode;
  level: number;
}

function TreeNodeComponent({ node, level }: TreeNodeProps) {
  const { expandedFolders, toggleFolder } = useTorrent();
  const isExpanded = expandedFolders.has(node.path);

  const handleToggle = () => {
    if (node.type === 'folder') {
      toggleFolder(node.path);
    }
  };

  return (
    <div className="animate-fade-in" style={{ animationDelay: `${level * 30}ms` }}>
      <div
        className={`flex items-center gap-2 py-1.5 px-3 rounded-lg transition-all duration-150 min-h-[36px]
          ${node.type === 'folder' ? 'cursor-pointer hover:bg-background-light' : 'cursor-default'}
        `}
        style={{ paddingLeft: `${level * 20 + 12}px` }}
        onClick={handleToggle}
      >
        {node.type === 'folder' ? (
          <ChevronRight
            className={`w-4 h-4 text-muted transition-transform duration-200 flex-shrink-0
              ${isExpanded ? 'rotate-90 text-accent' : ''}
            `}
          />
        ) : (
          <span className="w-4 h-4 flex-shrink-0" />
        )}

        {node.type === 'folder' ? (
          <Folder className="w-4 h-4 text-accent flex-shrink-0" />
        ) : (
          <File className="w-4 h-4 text-muted flex-shrink-0" />
        )}

        <span className="flex-1 truncate text-sm text-white">{node.name}</span>

        <span className="text-xs text-muted font-mono flex-shrink-0 ml-2">
          {formatFileSize(node.size)}
        </span>
      </div>

      {node.type === 'folder' && isExpanded && node.children && (
        <div>
          {node.children.map((child) => (
            <TreeNodeComponent key={child.path} node={child} level={level + 1} />
          ))}
        </div>
      )}
    </div>
  );
}

export function FileTree() {
  const { torrentData, dhtFailed, isDhtLookup, loading } = useTorrent();

  if (!torrentData) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted">
        <HardDrive className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">暂无文件信息</p>
      </div>
    );
  }

  if (isDhtLookup || loading) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted">
        <Loader2 className="w-12 h-12 mb-3 text-accent animate-spin" />
        <p className="text-sm text-accent">正在从 DHT 网络获取元数据...</p>
        <p className="text-xs text-muted-dark mt-1">
          正在查找对等节点，可能需要 30 秒
        </p>
      </div>
    );
  }

  if (dhtFailed && torrentData.files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted">
        <AlertTriangle className="w-12 h-12 mb-3 text-error opacity-70" />
        <p className="text-sm text-error font-medium">该链接当前无法解析</p>
        <p className="text-xs text-muted-dark mt-1">
          无法从 DHT 网络获取该磁力链接的元数据
        </p>
        <p className="text-xs text-muted-dark mt-2">
          可能原因：网络超时、无活跃对等节点或种子已失效
        </p>
      </div>
    );
  }

  if (torrentData.files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center py-12 text-muted">
        <HardDrive className="w-12 h-12 mb-3 opacity-50" />
        <p className="text-sm">暂无文件信息</p>
        <p className="text-xs text-muted-dark mt-1">
          磁力链接暂不包含文件列表
        </p>
      </div>
    );
  }

  const tree = buildFileTree(torrentData.files);

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between px-3 py-2 border-b border-border">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-accent" />
          <span className="text-sm font-medium text-white">
            文件列表 ({torrentData.files.length} 个文件)
          </span>
        </div>
        <span className="text-xs text-muted font-mono">
          总计 {formatFileSize(torrentData.size)}
        </span>
      </div>

      <div className="py-2 max-h-[400px] overflow-y-auto scrollbar-thin">
        {tree.map((node) => (
          <TreeNodeComponent key={node.path} node={node} level={0} />
        ))}
      </div>
    </div>
  );
}
