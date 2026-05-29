import net from 'net';
import crypto from 'crypto';
import DHT from 'bittorrent-dht';
import Protocol from 'bittorrent-protocol';
import utMetadata from 'ut_metadata';
import bencode from 'bencode';
import type { TorrentInfo } from '../../shared/torrent.js';
import { parseTorrentFile, getTrackerType } from './torrentParser.js';

const DEFAULT_TIMEOUT = 30000;
const PEER_CONNECT_TIMEOUT = 10000;

function generatePeerId(): Buffer {
  const prefix = Buffer.from('-TW0001-');
  const random = crypto.randomBytes(20 - prefix.length);
  return Buffer.concat([prefix, random]);
}

function fetchMetadataFromPeer(
  peerHost: string,
  peerPort: number,
  infoHash: Buffer,
  peerId: Buffer,
  timeout: number
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const socket = net.connect(peerPort, peerHost);
    socket.setTimeout(timeout);

    let wire: Protocol | null = null;
    let timedOut = false;

    const cleanup = () => {
      try {
        socket.destroy();
      } catch {
        // ignore
      }
    };

    const timeoutTimer = setTimeout(() => {
      timedOut = true;
      cleanup();
      reject(new Error('Peer connection timeout'));
    }, timeout);

    socket.on('connect', () => {
      try {
        wire = new Protocol();
        socket.pipe(wire as any).pipe(socket);

        wire.use(utMetadata());

        wire.on('handshake', () => {
          try {
            wire!.ut_metadata.fetch();
          } catch (e) {
            cleanup();
          }
        });

        wire.ut_metadata.on('metadata', (metadata: Buffer) => {
          clearTimeout(timeoutTimer);
          try {
            const expectedHash = crypto
              .createHash('sha1')
              .update(metadata)
              .digest('hex');

            if (expectedHash !== infoHash.toString('hex')) {
              cleanup();
              reject(new Error('Metadata hash mismatch'));
              return;
            }

            cleanup();
            resolve(metadata);
          } catch (e) {
            cleanup();
            reject(e instanceof Error ? e : new Error('Metadata verification failed'));
          }
        });

        wire.ut_metadata.on('warning', () => {
          cleanup();
          reject(new Error('Peer does not support ut_metadata'));
        });

        wire.on('error', (err: Error) => {
          cleanup();
          reject(err);
        });

        wire.on('end', () => {
          if (!timedOut) {
            cleanup();
            reject(new Error('Peer connection closed'));
          }
        });

        wire.handshake(infoHash, peerId);
      } catch (e) {
        cleanup();
        reject(e instanceof Error ? e : new Error('Wire initialization failed'));
      }
    });

    socket.on('error', (err) => {
      clearTimeout(timeoutTimer);
      cleanup();
      reject(err);
    });

    socket.on('timeout', () => {
      clearTimeout(timeoutTimer);
      timedOut = true;
      cleanup();
      reject(new Error('Peer connection timeout'));
    });
  });
}

export async function fetchMetadataFromDHT(
  infoHash: string,
  trackers: string[] = [],
  options: { timeout?: number } = {}
): Promise<TorrentInfo> {
  const timeout = options.timeout || DEFAULT_TIMEOUT;
  const infoHashBuf = Buffer.from(infoHash, 'hex');
  const peerId = generatePeerId();

  let dht: DHT | null = null;
  let resolved = false;

  return new Promise<TorrentInfo>((resolve, reject) => {
    const timeoutTimer = setTimeout(() => {
      if (!resolved) {
        resolved = true;
        if (dht) {
          dht.destroy();
          dht = null;
        }
        reject(new Error('DHT lookup timed out'));
      }
    }, timeout);

    const tryPeer = async (host: string, port: number) => {
      if (resolved) return;

      try {
        const metadata = await fetchMetadataFromPeer(
          host,
          port,
          infoHashBuf,
          peerId,
          PEER_CONNECT_TIMEOUT
        );

        if (resolved) return;
        resolved = true;
        clearTimeout(timeoutTimer);

        if (dht) {
          dht.destroy();
          dht = null;
        }

        const fakeTorrent = {
          info: bencode.decode(metadata),
          announce: trackers.length > 0 ? trackers[0] : '',
          'announce-list': trackers.length > 0 ? [trackers] : undefined,
        };

        const reEncoded = Buffer.from(bencode.encode(fakeTorrent));
        const result = await parseTorrentFile(reEncoded);
        resolve(result);
      } catch {
        // Ignore peer failures, try next one
      }
    };

    try {
      dht = new DHT();

      dht.on('error', () => {
        // Ignore DHT errors
      });

      dht.on('peer', (peer) => {
        if (resolved) return;
        void tryPeer(peer.host, peer.port);
      });

      dht.listen(() => {
        if (dht && !resolved) {
          dht.lookup(infoHashBuf);
        }
      });
    } catch (err) {
      if (!resolved) {
        resolved = true;
        clearTimeout(timeoutTimer);
        if (dht) {
          dht.destroy();
          dht = null;
        }
        reject(err instanceof Error ? err : new Error('DHT initialization failed'));
      }
    }
  });
}

export async function enrichMagnetWithDHT(
  magnetData: TorrentInfo,
  options: { timeout?: number } = {}
): Promise<TorrentInfo> {
  const trackers = magnetData.trackers.map((t) => t.url);

  if (magnetData.files.length > 0) {
    return magnetData;
  }

  try {
    const dhtResult = await fetchMetadataFromDHT(magnetData.infoHash, trackers, options);

    const mergedTrackers = [...magnetData.trackers];
    for (const tracker of dhtResult.trackers) {
      if (!mergedTrackers.some((t) => t.url === tracker.url)) {
        mergedTrackers.push(tracker);
      }
    }

    return {
      ...dhtResult,
      magnetURI: magnetData.magnetURI,
      trackers: mergedTrackers,
      webSeeds: dhtResult.webSeeds || magnetData.webSeeds,
      createdBy: dhtResult.createdBy || magnetData.createdBy,
      comment: dhtResult.comment || magnetData.comment,
      created: dhtResult.created || magnetData.created,
    };
  } catch (error) {
    throw new Error('该链接当前无法解析');
  }
}

export { getTrackerType };
