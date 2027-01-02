import { formatLocalDate } from '../domain/sanitize.js';
import type { RadarStore } from '../storage/store.js';
import type { GenerationCoordinator } from './generate-edition.js';

const DAILY_CHECK_INTERVAL_MS = 5 * 60 * 1000;
const FAILED_RUN_RETRY_MS = 6 * 60 * 60 * 1000;

// 重启补刊与定时巡检是同一种自动尝试，按日报日期共用等待期。
export async function isAutomaticRunDue(store: RadarStore, date: string): Promise<boolean> {
  if (await store.getEdition(date)) return false;
  const latest = await store.getLatestRun(date);
  if (latest?.status === 'no_updates') return false;
  if (latest?.status === 'failed' || latest?.status === 'running') {
    const lastAttempt = Date.parse(latest.status === 'failed' ? latest.finishedAt ?? latest.startedAt : latest.startedAt);
    return Date.now() - lastAttempt >= FAILED_RUN_RETRY_MS;
  }
  return true;
}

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
      void this.tick().catch(error => {
        console.error('日报定时检查失败', error instanceof Error ? error.message : String(error));
      });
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
    if (!(await isAutomaticRunDue(this.store, today))) return false;
    const result = await this.coordinator.triggerRun({ date: today, trigger: 'scheduled' });
    return result.accepted;
  }
}
