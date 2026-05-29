## 1. 架构设计

```mermaid
graph TD
    subgraph "前端层"
        A["React 18 + TypeScript"]
        B["文件上传组件"]
        C["磁力链接输入组件"]
        D["树形文件展示组件"]
        E["信息面板组件"]
        F["Tailwind CSS 样式"]
    end

    subgraph "后端层"
        G["Express 4 + TypeScript"]
        H["Torrent 解析服务"]
        I["磁力链接处理"]
        J["API 路由"]
    end

    subgraph "核心依赖"
        K["parse-torrent (种子解析)"]
        L["magnet-uri (磁力链接解析)"]
        M["lucide-react (图标库)"]
        N["zustand (状态管理)"]
    end

    A --> B & C & D & E
    B --> J
    C --> J
    J --> H & I
    H --> K
    I --> L
    J --> A
```

## 2. 技术描述

- **前端**：React@18 + TypeScript + Vite + TailwindCSS@3 + zustand + lucide-react
- **后端**：Express@4 + TypeScript + ESM
- **核心库**：parse-torrent、magnet-uri
- **构建工具**：Vite
- **包管理器**：pnpm（优先）或 npm

## 3. 目录结构

```
.
├── src/                    # 前端源码
│   ├── components/        # 组件目录
│   │   ├── FileUpload.tsx
│   │   ├── MagnetInput.tsx
│   │   ├── FileTree.tsx
│   │   ├── TorrentInfo.tsx
│   │   ├── TrackerList.tsx
│   │   └── PieceInfo.tsx
│   ├── hooks/             # 自定义 hooks
│   │   └── useTorrent.ts
│   ├── store/             # 状态管理
│   │   └── useTorrentStore.ts
│   ├── types/             # 类型定义
│   │   └── torrent.ts
│   ├── utils/             # 工具函数
│   │   └── format.ts
│   ├── pages/             # 页面
│   │   └── Home.tsx
│   ├── App.tsx
│   ├── main.tsx
│   └── index.css
├── api/                   # 后端源码
│   ├── index.ts
│   ├── routes/
│   │   └── torrent.ts
│   ├── services/
│   │   └── torrentParser.ts
│   └── types/
│       └── index.ts
├── shared/                # 共享类型
│   └── torrent.ts
├── vite.config.ts
├── tailwind.config.js
├── tsconfig.json
└── package.json
```

## 4. 路由定义

| 路由 | 用途 |
|------|------|
| `/` | 首页，包含上传、输入、结果展示 |
| `/api/torrent/parse-file` | POST 解析上传的 .torrent 文件 |
| `/api/torrent/parse-magnet` | POST 解析磁力链接 |

## 5. API 定义

### 5.1 类型定义

```typescript
// shared/torrent.ts
export interface TorrentFile {
  path: string;
  name: string;
  size: number;
  offset?: number;
}

export interface TrackerInfo {
  url: string;
  type: 'udp' | 'http' | 'https' | 'wss';
}

export interface TorrentInfo {
  name: string;
  infoHash: string;
  infoHashV2?: string;
  size: number;
  pieceSize: number;
  pieceCount: number;
  pieces: string[];
  files: TorrentFile[];
  trackers: TrackerInfo[];
  webSeeds?: string[];
  created?: Date;
  createdBy?: string;
  comment?: string;
  magnetURI: string;
}

export interface ParseRequest {
  magnet?: string;
}

export interface ParseResponse {
  success: boolean;
  data?: TorrentInfo;
  error?: string;
}
```

### 5.2 API 接口

**POST /api/torrent/parse-file**
- 请求：multipart/form-data，包含 .torrent 文件
- 响应：`ParseResponse`

**POST /api/torrent/parse-magnet**
- 请求：`{ magnet: string }`
- 响应：`ParseResponse`

## 6. 服务端架构

```mermaid
graph LR
    A["API 路由层 (routes/torrent.ts)"] --> B["服务层 (services/torrentParser.ts)"]
    B --> C["parse-torrent 库"]
    B --> D["magnet-uri 库"]
    C --> E["元数据提取"]
    D --> E
    E --> F["格式化返回数据"]
```

## 7. 数据模型

### 7.1 种子元数据模型

```mermaid
erDiagram
    TORRENT_INFO {
        string name "种子名称"
        string infoHash "信息哈希"
        number size "总大小(字节)"
        number pieceSize "分片大小"
        number pieceCount "分片数量"
        string[] pieces "分片哈希列表"
        Date created "创建时间"
        string createdBy "创建者"
        string comment "备注"
        string magnetURI "磁力链接"
    }

    TORRENT_FILE {
        string path "文件路径"
        string name "文件名"
        number size "文件大小"
        number offset "偏移量"
    }

    TRACKER {
        string url "Tracker 地址"
        string type "协议类型"
    }

    TORRENT_INFO ||--o{ TORRENT_FILE : "包含"
    TORRENT_INFO ||--o{ TRACKER : "使用"
```

## 8. 前端状态管理

使用 zustand 管理种子解析状态：

```typescript
// src/store/useTorrentStore.ts
interface TorrentState {
  loading: boolean;
  error: string | null;
  torrentData: TorrentInfo | null;
  expandedFolders: Set<string>;
  activeTab: 'files' | 'trackers' | 'pieces';
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setTorrentData: (data: TorrentInfo | null) => void;
  toggleFolder: (path: string) => void;
  setActiveTab: (tab: 'files' | 'trackers' | 'pieces') => void;
  clear: () => void;
}
```

