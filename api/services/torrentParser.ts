import parseTorrent from 'parse-torrent';
import { encode as encodeMagnet, decode as decodeMagnet } from 'magnet-uri';
import iconv from 'iconv-lite';
import bencode from 'bencode';
import crypto from 'crypto';
import type { TorrentInfo, TrackerInfo } from '../../shared/torrent.js';

function getTrackerType(url: string): TrackerInfo['type'] {
  if (url.startsWith('udp://')) return 'udp';
  if (url.startsWith('https://')) return 'https';
  if (url.startsWith('wss://')) return 'wss';
  if (url.startsWith('http://')) return 'http';
  return 'http';
}

function parsePieces(pieces: Buffer): string[] {
  const result: string[] = [];
  for (let i = 0; i < pieces.length; i += 20) {
    result.push(pieces.slice(i, i + 20).toString('hex'));
  }
  return result;
}

function isValidUtf8(buffer: Uint8Array): boolean {
  try {
    const text = Buffer.from(buffer).toString('utf8');
    const reEncoded = Buffer.from(text, 'utf8');
    return Buffer.from(buffer).equals(reEncoded);
  } catch {
    return false;
  }
}

function toBuffer(raw: unknown): Buffer {
  if (Buffer.isBuffer(raw)) return raw;
  if (ArrayBuffer.isView(raw)) return Buffer.from(raw as Uint8Array);
  return Buffer.from(String(raw));
}

function decodeTextSafe(raw: unknown): string {
  const buf = toBuffer(raw);

  if (isValidUtf8(buf)) {
    return buf.toString('utf8');
  }

  const encodings = ['gbk', 'gb2312', 'gb18030', 'big5', 'shift_jis', 'euc-kr', 'euc-jp'];

  for (const enc of encodings) {
    try {
      if (!iconv.encodingExists(enc)) continue;
      const decoded = iconv.decode(buf, enc);
      const reEncoded = iconv.encode(decoded, enc);
      if (buf.equals(reEncoded)) {
        return decoded;
      }
    } catch {
      continue;
    }
  }

  return buf.toString('utf8');
}

function fixTorrentEncoding(torrent: Record<string, any>): Record<string, any> {
  const stringFields = ['name', 'created by', 'comment'];
  const pathFields = ['path', 'path.utf-8'];

  if (torrent.info) {
    for (const field of stringFields) {
      if (torrent.info[field] && ArrayBuffer.isView(torrent.info[field])) {
        torrent.info[field] = Buffer.from(decodeTextSafe(torrent.info[field]), 'utf8');
      }
    }

    if (torrent.info.files && Array.isArray(torrent.info.files)) {
      for (const file of torrent.info.files) {
        for (const pathField of pathFields) {
          if (file[pathField] && Array.isArray(file[pathField])) {
            file[pathField] = file[pathField].map((part: unknown) =>
              ArrayBuffer.isView(part)
                ? Buffer.from(decodeTextSafe(part), 'utf8')
                : part
            );
          }
        }
      }
    }
  }

  for (const field of stringFields) {
    if (torrent[field] && ArrayBuffer.isView(torrent[field])) {
      torrent[field] = Buffer.from(decodeTextSafe(torrent[field]), 'utf8');
    }
  }

  return torrent;
}

function transformParsedTorrent(parsed: parseTorrent.Instance): TorrentInfo {
  const trackers: TrackerInfo[] = (parsed.announce || []).map((url) => ({
    url,
    type: getTrackerType(url),
  }));

  return {
    name: parsed.name,
    infoHash: parsed.infoHash,
    infoHashV2: parsed.infoHashV2,
    size: parsed.length,
    pieceSize: parsed.pieceLength,
    pieceCount: parsed.pieces?.length ? parsed.pieces.length / 20 : 0,
    pieces: parsed.pieces ? parsePieces(parsed.pieces) : [],
    files: (parsed.files || []).map((file) => ({
      path: file.path,
      name: file.name,
      size: file.length,
      offset: file.offset,
    })),
    trackers,
    webSeeds: parsed.urlList,
    created: parsed.created ? new Date(parsed.created) : undefined,
    createdBy: parsed.createdBy,
    comment: parsed.comment,
    magnetURI: parsed.magnetURI || encodeMagnet({
      xt: `urn:btih:${parsed.infoHash}`,
      dn: parsed.name,
      tr: parsed.announce,
    }),
  };
}

function containsReplacementChars(str: string): boolean {
  let count = 0;
  for (let i = 0; i < str.length; i++) {
    if (str.charCodeAt(i) === 0xFFFD) {
      count++;
    }
  }
  return count > 0;
}

function resultHasEncodingIssues(parsed: TorrentInfo): boolean {
  if (containsReplacementChars(parsed.name)) return true;
  if (parsed.createdBy && containsReplacementChars(parsed.createdBy)) return true;
  if (parsed.comment && containsReplacementChars(parsed.comment)) return true;
  for (const file of parsed.files) {
    if (containsReplacementChars(file.name)) return true;
    if (containsReplacementChars(file.path)) return true;
  }
  return false;
}

async function tryParseWithEncodingFix(buffer: Buffer): Promise<TorrentInfo> {
  try {
    const parsed = await parseTorrent(buffer);
    const result = transformParsedTorrent(parsed);
    
    if (resultHasEncodingIssues(result)) {
      throw new Error('Detected encoding issues in parsed result');
    }
    
    return result;
  } catch (primaryError) {
    const primaryMsg = primaryError instanceof Error ? primaryError.message : String(primaryError);
    const isEncodingError = /utf|encode|decode|invalid|character|unicode|U\+FFFD|replacement|encoding issue/i.test(primaryMsg)
      || primaryError instanceof TypeError;

    if (!isEncodingError) {
      throw primaryError;
    }

    try {
      const decoded = bencode.decode(buffer) as Record<string, any>;
      const fixed = fixTorrentEncoding(decoded);
      const reEncoded = Buffer.from(bencode.encode(fixed));
      const parsed = await parseTorrent(reEncoded);
      return transformParsedTorrent(parsed);
    } catch (secondError) {
      throw primaryError;
    }
  }
}

function manuallyParseTorrent(buffer: Buffer): TorrentInfo {
  const decoded = bencode.decode(buffer) as Record<string, any>;

  if (!decoded.info) {
    throw new Error('Invalid torrent: missing info dictionary');
  }

  const info = decoded.info;
  const nameBuf = info['name.utf-8'] || info.name;
  const name = nameBuf ? decodeTextSafe(nameBuf) : 'Unknown';

  const infoBuf = Buffer.from(bencode.encode(info));
  const infoHash = crypto.createHash('sha1').update(infoBuf).digest('hex');

  const files: { path: string; name: string; size: number; offset?: number }[] = [];
  let totalSize = 0;

  if (info.files && Array.isArray(info.files)) {
    for (const file of info.files) {
      const pathParts = (file['path.utf-8'] || file.path || []).map((p: Uint8Array) =>
        ArrayBuffer.isView(p) ? decodeTextSafe(p) : String(p)
      );
      const filePath = [name, ...pathParts].join('/');
      const fileName = pathParts.length > 0 ? pathParts[pathParts.length - 1] : name;
      const fileSize = typeof file.length === 'number' ? file.length : 0;

      files.push({
        path: filePath,
        name: fileName,
        size: fileSize,
        offset: totalSize,
      });
      totalSize += fileSize;
    }
  } else {
    const fileSize = typeof info.length === 'number' ? info.length : 0;
    files.push({
      path: name,
      name,
      size: fileSize,
    });
    totalSize = fileSize;
  }

  const trackers: TrackerInfo[] = [];
  if (Array.isArray(decoded['announce-list'])) {
    for (const tier of decoded['announce-list']) {
      if (Array.isArray(tier)) {
        for (const url of tier) {
          if (ArrayBuffer.isView(url)) {
            const urlStr = toBuffer(url).toString('utf8');
            if (!trackers.some((t) => t.url === urlStr)) {
              trackers.push({ url: urlStr, type: getTrackerType(urlStr) });
            }
          }
        }
      }
    }
  } else if (decoded.announce && ArrayBuffer.isView(decoded.announce)) {
    const urlStr = toBuffer(decoded.announce).toString('utf8');
    trackers.push({ url: urlStr, type: getTrackerType(urlStr) });
  }

  const pieceLength = typeof info['piece length'] === 'number' ? info['piece length'] : 0;
  const pieces = info.pieces ? parsePieces(toBuffer(info.pieces)) : [];
  const pieceCount = pieces.length;

  const createdBy = decoded['created by'] && ArrayBuffer.isView(decoded['created by'])
    ? decodeTextSafe(toBuffer(decoded['created by']))
    : undefined;
  const comment = decoded.comment && ArrayBuffer.isView(decoded.comment)
    ? decodeTextSafe(toBuffer(decoded.comment))
    : undefined;
  const created = decoded['creation date'] && typeof decoded['creation date'] === 'number'
    ? new Date(decoded['creation date'] * 1000)
    : undefined;

  const webSeeds: string[] = [];
  if (decoded['url-list']) {
    const urlList = Array.isArray(decoded['url-list']) ? decoded['url-list'] : [decoded['url-list']];
    for (const url of urlList) {
      if (ArrayBuffer.isView(url)) {
        const buf = toBuffer(url);
        if (buf.length > 0) {
          webSeeds.push(buf.toString('utf8'));
        }
      }
    }
  }

  const magnetURI = encodeMagnet({
    xt: `urn:btih:${infoHash}`,
    dn: name,
    tr: trackers.map((t) => t.url),
  });

  return {
    name,
    infoHash,
    size: totalSize,
    pieceSize: pieceLength,
    pieceCount,
    pieces,
    files,
    trackers,
    webSeeds: webSeeds.length > 0 ? webSeeds : undefined,
    created,
    createdBy,
    comment,
    magnetURI,
  };
}

export async function parseTorrentFile(buffer: Buffer): Promise<TorrentInfo> {
  try {
    return await tryParseWithEncodingFix(buffer);
  } catch (error) {
    try {
      return manuallyParseTorrent(buffer);
    } catch {
      const message = error instanceof Error ? error.message : 'Failed to parse torrent file';
      throw new Error(message);
    }
  }
}

export async function parseMagnetLink(magnetUri: string): Promise<TorrentInfo> {
  const parsed = decodeMagnet(magnetUri);

  if (!parsed.infoHash) {
    throw new Error('Invalid magnet link: missing info hash');
  }

  const trackers: TrackerInfo[] = ((parsed.tr as string[]) || []).map((url) => ({
    url,
    type: getTrackerType(url),
  }));

  const displayName = (parsed.dn as string) || 'Unknown';
  const infoHash = parsed.infoHash as string;

  return {
    name: displayName,
    infoHash,
    infoHashV2: undefined,
    size: 0,
    pieceSize: 0,
    pieceCount: 0,
    pieces: [],
    files: [],
    trackers,
    webSeeds: parsed.ws as string[],
    created: undefined,
    createdBy: undefined,
    comment: undefined,
    magnetURI: magnetUri,
  };
}

export { getTrackerType };
