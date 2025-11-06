import { ethers } from 'ethers';
import { config } from '../config';
import { getWallet } from './provider';
import { VOTER_ABI } from '../abis';
import { loadState, saveState } from '../utils/state';

export async function castVoteForPool(pool: string, doReset = true) {
  const wallet = getWallet();
  const voter = new ethers.Contract(config.voter, VOTER_ABI, wallet);
  const state = loadState();

  if (state.lastVotedPool && state.lastVotedPool.toLowerCase() === pool.toLowerCase()) {
    console.log('Vote unchanged; skipping vote transaction.');
    return { skipped: true } as const;
  }

  if (doReset && state.lastVotedPool && state.lastVotedPool.toLowerCase() !== pool.toLowerCase()) {
    if (config.dryRun) {
      console.log(`[DRY_RUN] Would reset votes for tokenId ${config.veNftId}`);
    } else {
      const tx = await voter.reset(config.veNftId);
      console.log('Reset tx sent:', tx.hash);
      await tx.wait();
    }
  }

  if (config.dryRun) {
    console.log(`[DRY_RUN] Would vote 100% for pool ${pool}`);
  } else {
    const pools = [pool];
    const weights = [100]; // 100% to one pool
    const tx = await voter.vote(config.veNftId, pools, weights);
    console.log('Vote tx sent:', tx.hash);
    await tx.wait();
  }

  saveState({ lastVotedPool: pool });
  return { skipped: false } as const;
}

