declare module 'bittorrent-dht' {
  import { EventEmitter } from 'events';

  interface DHTOptions {
    nodeId?: string | Buffer;
    bootstrap?: string[] | false;
    host?: string;
    concurrency?: number;
    hash?: (buf: Buffer) => Buffer;
    krpc?: any;
    timeBucketOutdated?: number;
    maxAge?: number;
    verify?: (signature: Buffer, value: Buffer, publicKey: Buffer) => boolean;
  }

  interface Peer {
    host: string;
    port: number;
  }

  class DHT extends EventEmitter {
    constructor(opts?: DHTOptions);
    listen(port?: number, address?: string, onlistening?: () => void): void;
    listen(onlistening?: () => void): void;
    address(): { address: string; family: string; port: number };
    lookup(
      infoHash: string | Buffer,
      callback?: (err: Error | null, nodesFound: number) => void
    ): () => void;
    announce(infoHash: string | Buffer, port?: number, callback?: () => void): void;
    destroy(callback?: () => void): void;
    on(event: 'peer', listener: (peer: Peer, infoHash: Buffer, from: { address: string; port: number }) => void): this;
    on(event: 'listening', listener: () => void): this;
    on(event: 'error', listener: (err: Error) => void): this;
    on(event: string, listener: (...args: any[]) => void): this;
  }

  export default DHT;
}

declare module 'bittorrent-protocol' {
  import { EventEmitter } from 'events';
  import { Duplex, Writable } from 'stream';

  interface WireOptions {
    type?: 'incoming' | 'outgoing';
    peerId?: Buffer;
    infoHash?: Buffer;
  }

  interface Extension {
    name: string;
    onHandshake?: (infoHash: Buffer, peerId: Buffer, extensions: any) => void;
    onExtendedHandshake?: (handshake: any) => void;
    onMessage?: (buf: Buffer) => void;
  }

  interface UTMetaDataExtension extends EventEmitter {
    fetch(): void;
    cancel(): void;
    setMetadata(metadata: Buffer): void;
    on(event: 'metadata', listener: (metadata: Buffer) => void): this;
    on(event: 'warning', listener: (err: Error) => void): this;
    on(event: string, listener: (...args: any[]) => void): this;
  }

  class Wire extends EventEmitter {
    constructor(opts?: WireOptions);
    readonly peerId: Buffer | null;
    readonly peerIdBuffer: Buffer | null;
    readonly infoHash: Buffer | null;
    readonly amChoking: boolean;
    readonly amInterested: boolean;
    readonly peerChoking: boolean;
    readonly peerInterested: boolean;
    ut_metadata?: UTMetaDataExtension;
    pipe<T extends Writable>(dest: T, options?: { end?: boolean }): T;
    unpipe<T extends Writable>(dest: T): void;
    end(chunk?: any, encoding?: string, cb?: () => void): void;
    destroy(): void;
    handshake(infoHash: string | Buffer, peerId: string | Buffer, extensions?: any): void;
    have(piece: number): void;
    bitfield(bitfield: any): void;
    interested(): void;
    uninterested(): void;
    choke(): void;
    unchoke(): void;
    request(piece: number, offset: number, length: number, callback?: (err: Error | null, buffer: Buffer) => void): void;
    cancel(piece: number, offset: number, length: number): void;
    piece(piece: number, offset: number, buffer: Buffer): void;
    use(extension: Extension | ((wire: Wire) => Extension)): void;
    setKeepAlive(enable: boolean): void;
    setTimeout(ms: number, callback?: () => void): void;
    on(event: 'handshake', listener: (infoHash: Buffer, peerId: Buffer, extensions: any) => void): this;
    on(event: 'interested' | 'uninterested' | 'choke' | 'unchoke', listener: () => void): this;
    on(event: 'have', listener: (piece: number) => void): this;
    on(event: 'bitfield', listener: (bitfield: any) => void): this;
    on(event: 'request', listener: (piece: number, offset: number, length: number, respond: () => void) => void): this;
    on(event: 'piece', listener: (piece: number, offset: number, buffer: Buffer) => void): this;
    on(event: 'timeout' | 'error' | 'end' | 'close' | 'finish', listener: () => void): this;
    on(event: string, listener: (...args: any[]) => void): this;
    [key: string]: any;
  }

  export default Wire;
}

declare module 'ut_metadata' {
  import { EventEmitter } from 'events';

  interface UTMetaData extends EventEmitter {
    fetch(): void;
    cancel(): void;
    setMetadata(metadata: Buffer): void;
    on(event: 'metadata', listener: (metadata: Buffer) => void): this;
    on(event: 'warning', listener: (err: Error) => void): this;
    on(event: string, listener: (...args: any[]) => void): this;
  }

  function utMetaData(metadata?: Buffer): (wire: any) => UTMetaData;

  export default utMetaData;
}
