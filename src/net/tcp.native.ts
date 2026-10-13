import { NativeModules } from 'react-native';
import type { TcpLib } from './tcp';

/**
 * react-native-tcp-socket, when this build includes it. Expo Go does not ship the
 * native module, and the library touches it as soon as it is imported, so it is
 * only required once we know it is there.
 */
export function getTcp(): TcpLib | null {
  if (!NativeModules.TcpSockets) return null;
  try {
    // a lazy require on purpose: importing it without the native module crashes on start
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    return require('react-native-tcp-socket').default as TcpLib;
  } catch {
    return null;
  }
}
