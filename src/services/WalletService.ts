export type HolderTier = 'none' | 'bronze' | 'silver' | 'gold';
/** Interface only: plug a real wallet connector (WalletConnect, Phantom...) in later. */
export interface WalletService {
  isConnected(): boolean;
  address(): string | null;
  holderTier(): HolderTier;
}
export class StubWallet implements WalletService {
  isConnected(): boolean {
    return false;
  }
  address(): string | null {
    return null;
  }
  holderTier(): HolderTier {
    return 'none';
  }
}
export const wallet: WalletService = new StubWallet();
