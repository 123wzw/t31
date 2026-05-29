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
  dhtFailed?: boolean;
}

export interface ParseResponse {
  success: boolean;
  data?: TorrentInfo;
  error?: string;
}

export type ActiveTab = 'files' | 'trackers' | 'pieces';
