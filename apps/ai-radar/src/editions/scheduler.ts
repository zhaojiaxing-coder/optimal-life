import { formatLocalDate } from '../domain/sanitize.js';
import type { RadarStore } from '../storage/store.js';
import type { GenerationCoordinator } from './generate-edition.js';

const DAILY_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const FAILED_RUN_RETRY_MS = 6 * 60 * 60 * 1000;

export class DailyScheduler {
  private timer: NodeJS.Timeout | undefined;
  private readonly store: RadarStore;
  private readonly coordinator: GenerationCoordinator;
  private readonly intervalMs: number;

  constructor(
    store: RadarStore,
    coordinator: GenerationCoordinator,
    intervalMs = DAILY_CHECK_INTERVAL_MS,
  ) {
    this.store = store;
    this.coordinator = coordinator;
    this.intervalMs = intervalMs;
  }

  start(): void {
    if (this.timer) return;
    this.timer = setInterval(() => {
      void this.tick();
    }, this.intervalMs);
    this.timer.unref();
  }

  stop(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = undefined;
    }
  }

  async tick(today: string = formatLocalDate()): Promise<boolean> {
    if (this.coordinator.getActiveRun()) return false;
    const existing = await this.store.getEdition(today);
    if (existing) return false;
    const latestRun = await this.store.getLatestRun();
    if (
      latestRun &&
      latestRun.date === today &&
      (latestRun.status === 'no_updates' || latestRun.status === 'running')
    ) {
      return false;
    }
    // Avoid auto-retrying continuously on the same day if a scheduled/startup run already failed recently.
    if (latestRun && latestRun.date === today && latestRun.status === 'failed') {
      const finishedTs = Date.parse(latestRun.finishedAt ?? latestRun.startedAt);
      if (Number.isFinite(finishedTs) && Date.now() - finishedTs < FAILED_RUN_RETRY_MS) {
        return false;
      }
    }
    await this.coordinator.triggerRun({ date: today, trigger: 'scheduled' });
    return true;
  }
}
