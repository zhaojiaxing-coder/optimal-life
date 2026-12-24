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
    const existing = await this.store.getEdition(today);
    if (existing) return false;
    const latestRun = await this.store.getLatestRun(today);
    if (latestRun?.status === 'no_updates') return false;
    // 进程退出可能留下 running 记录。真正执行中的任务由上方的内存状态判断。
    if (latestRun?.status === 'failed' || latestRun?.status === 'running') {
      const lastAttempt = Date.parse(latestRun.finishedAt ?? latestRun.startedAt);
      if (Date.now() - lastAttempt < FAILED_RUN_RETRY_MS) return false;
    }
    const result = await this.coordinator.triggerRun({ date: today, trigger: 'scheduled' });
    return result.accepted;
  }
}
