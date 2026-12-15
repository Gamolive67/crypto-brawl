import { CFG } from '../config';

export class Score {
  coins = 0;
  gems = 0;
  koScore = 0;
  smashes = 0;
  bonus = 0;
  kos = 0;
  total(distanceM: number): number {
    return (
      Math.floor(distanceM) +
      this.coins * CFG.score.coin +
      this.gems * CFG.score.gem +
      this.koScore +
      this.smashes * CFG.score.smash +
      this.bonus
    );
  }
  reset(): void {
    this.coins = this.gems = this.koScore = this.smashes = this.bonus = this.kos = 0;
  }
}
