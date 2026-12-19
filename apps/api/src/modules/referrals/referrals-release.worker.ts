import { Injectable, Logger, OnApplicationBootstrap, OnModuleDestroy } from '@nestjs/common';

import { PrismaService } from '../../database/prisma.service';
import { ReferralsService } from './referrals.service';

/**
 * ReferralsReleaseWorker
 *
 * Periodically releases PENDING referral rewards whose return window has elapsed.
 * Protected by Distributed Cluster Lease (cluster_locks table) so only one API
 * instance executes each cycle in clustered deployments.
 */
@Injectable()
export class ReferralsReleaseWorker implements OnApplicationBootstrap, OnModuleDestroy {
  private readonly logger = new Logger(ReferralsReleaseWorker.name);
  private timer: NodeJS.Timeout | null = null;
  private readonly LOCK_NAME = 'referrals_release_worker';
  private readonly instanceId = `api_${process.pid}_${Math.random().toString(36).substring(2, 7)}`;
  private isRunning = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly referralsService: ReferralsService,
  ) {}

  onApplicationBootstrap() {
    const rawInterval = process.env.REFERRALS_RELEASE_INTERVAL_MS?.trim();
    const parsedInterval = rawInterval ? Number(rawInterval) : Number.NaN;
    const intervalMs =
      Number.isFinite(parsedInterval) && parsedInterval >= 0 ? parsedInterval : 86400000;

    if (intervalMs === 0) {
      this.logger.log(
        `[ReferralsReleaseWorker] Scheduled release disabled via REFERRALS_RELEASE_INTERVAL_MS=0.`,
      );
      return;
    }

    // Initial warmup 30s after startup
    setTimeout(() => {
      void this.runCycle('startup');
    }, 30000);

    // Run every 24 hours by default (86,400,000 ms) so serverless DBs can scale to zero
    this.timer = setInterval(() => {
      void this.runCycle('scheduled');
    }, intervalMs);
  }

  onModuleDestroy() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  async runCycle(triggerSource = 'scheduled') {
    if (this.isRunning) {
      return { executed: false, reason: 'ALREADY_RUNNING' };
    }

    this.isRunning = true;
    let lockAcquired = false;

    try {
      const rowsAffected = await this.prisma.db.$executeRawUnsafe(`
        INSERT INTO "cluster_locks" ("id", "lockedBy", "lockedAt", "expiresAt", "updatedAt")
        VALUES ('${this.LOCK_NAME}', '${this.instanceId}', NOW(), NOW() + INTERVAL '5 minutes', NOW())
        ON CONFLICT ("id") DO UPDATE
        SET "lockedBy" = '${this.instanceId}', "lockedAt" = NOW(), "expiresAt" = NOW() + INTERVAL '5 minutes', "updatedAt" = NOW()
        WHERE "cluster_locks"."expiresAt" < NOW();
      `);

      lockAcquired = rowsAffected > 0;
      if (!lockAcquired) {
        return { executed: false, reason: 'LEASE_HELD_BY_PEER' };
      }

      const stats = await this.referralsService.releaseDueRewards(100);
      if (stats.released > 0 || stats.cancelled > 0) {
        this.logger.log(
          `[ReferralsReleaseWorker] (${triggerSource}) Released: ${stats.released}, Cancelled: ${stats.cancelled}`,
        );
      }
      return { executed: true, stats };
    } catch (err) {
      this.logger.error(`[ReferralsReleaseWorker] Cycle failed:`, err);
      return { executed: false, reason: 'ERROR' };
    } finally {
      if (lockAcquired) {
        try {
          await this.prisma.db.$executeRawUnsafe(
            `DELETE FROM "cluster_locks" WHERE "id" = '${this.LOCK_NAME}' AND "lockedBy" = '${this.instanceId}';`,
          );
        } catch {
          // Lease will auto-expire
        }
      }
      this.isRunning = false;
    }
  }
}
