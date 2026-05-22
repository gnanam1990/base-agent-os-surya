import { ethers } from 'ethers';
import { Strategy, Allocation, suryaRegistryAbi } from '@surya/core';
import { discoverAll } from '@surya/discovery';
import { optimize, blendedAPR } from '@surya/optimizer';

export interface RebalanceConfig {
  rpcUrl: string;
  privateKey: string;
  registryAddress: string;
  strategyId: string;
  strategy: Strategy;
  intervalMs: number;
}

export interface RebalanceLog {
  timestamp: number;
  oldAprBps: number;
  newAprBps: number;
  oldAllocations: Allocation[];
  newAllocations: Allocation[];
  txHashes: string[];
}

export class RebalanceWorker {
  private config: RebalanceConfig;
  private provider: ethers.JsonRpcProvider;
  private signer: ethers.Wallet;
  private registry: ethers.Contract;
  private currentAllocations: Allocation[] = [];
  private running = false;

  constructor(config: RebalanceConfig) {
    this.config = config;
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this.signer = new ethers.Wallet(config.privateKey, this.provider);
    this.registry = new ethers.Contract(config.registryAddress, suryaRegistryAbi, this.signer);
  }

  async start(): Promise<void> {
    this.running = true;
    console.log(`Rebalance worker started for strategy ${this.config.strategyId}`);

    while (this.running) {
      try {
        await this.checkAndRebalance();
      } catch (error) {
        console.error('Rebalance check failed:', error);
      }
      await this.sleep(this.config.intervalMs);
    }
  }

  stop(): void {
    this.running = false;
    console.log('Rebalance worker stopped');
  }

  private async checkAndRebalance(): Promise<RebalanceLog | null> {
    const strategy = this.config.strategy;

    // Discover fresh opportunities
    const opts = await discoverAll({
      max_risk_score: strategy.risk_tolerance,
    });

    // Optimize allocation
    const newAllocations = optimize(strategy, opts);
    const newApr = blendedAPR(newAllocations);
    const currentApr = blendedAPR(this.currentAllocations);

    // Check if rebalance is warranted
    const aprDelta = newApr - currentApr;
    if (aprDelta < strategy.rebalance_threshold_bps) {
      console.log(`APR delta ${aprDelta} bps below threshold ${strategy.rebalance_threshold_bps} bps. Skipping.`);
      return null;
    }

    console.log(`Rebalancing: APR delta ${aprDelta} bps exceeds threshold. Executing...`);

    // Execute rebalance
    const txHashes: string[] = [];

    // Withdraw from old positions not in new
    for (const old of this.currentAllocations) {
      const stillNeeded = newAllocations.find(
        (n) => n.pool_address === old.pool_address && n.venue === old.venue
      );
      if (!stillNeeded) {
        // Would call venue-specific withdraw here
        console.log(`Withdrawing from ${old.venue}:${old.pool_address}`);
      }
    }

    // Deposit into new positions
    for (const alloc of newAllocations) {
      const existing = this.currentAllocations.find(
        (o) => o.pool_address === alloc.pool_address && o.venue === alloc.venue
      );
      if (!existing || existing.amount_usd !== alloc.amount_usd) {
        // Would call venue-specific deposit here
        console.log(`Depositing $${alloc.amount_usd} to ${alloc.venue}:${alloc.pool_address}`);
      }
    }

    // Update state
    const log: RebalanceLog = {
      timestamp: Date.now(),
      oldAprBps: currentApr,
      newAprBps: newApr,
      oldAllocations: this.currentAllocations,
      newAllocations,
      txHashes,
    };

    this.currentAllocations = newAllocations;
    return log;
  }

  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

export { optimize, blendedAPR, discoverAll };
