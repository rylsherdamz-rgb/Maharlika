/** The slice of react-native-tcp-socket (a Node `net` look-alike) that co-op uses. */
export interface TcpSocket {
  on(event: 'data', cb: (data: string | { toString(): string }) => void): unknown;
  on(event: 'close', cb: () => void): unknown;
  on(event: 'error', cb: (err: Error) => void): unknown;
  setEncoding(enc: 'utf8'): unknown;
  setNoDelay(noDelay?: boolean): unknown;
  write(data: string): unknown;
  destroy(): unknown;
}

export interface TcpServer {
  listen(opts: { port: number; host: string }, cb?: () => void): unknown;
  on(event: 'error', cb: (err: Error) => void): unknown;
  close(): unknown;
}

export interface TcpLib {
  createServer(onConnection: (socket: TcpSocket) => void): TcpServer;
  createConnection(opts: { host: string; port: number; connectTimeout?: number }, cb: () => void): TcpSocket;
}

/** Web (and any build without the native module): no sockets, so no co-op. */
export function getTcp(): TcpLib | null {
  return null;
}
