import { ethers } from 'ethers';
import { config } from '../config';
import { getWallet } from './provider';
import { REWARDS_DISTRIBUTOR_ABI } from '../abis';

export async function claimRebaseIfConfigured() {
  if (!config.rewardsDistributor) {
    console.log('RewardsDistributor not configured; skipping rebase claim.');
    return;
  }
  const wallet = getWallet();
  const distributor = new ethers.Contract(config.rewardsDistributor, REWARDS_DISTRIBUTOR_ABI, wallet);
  if (config.dryRun) {
    console.log(`[DRY_RUN] Would claim rebase for tokenId ${config.veNftId}`);
  } else {
    const tx = await distributor.claim(config.veNftId);
    console.log('Rebase claim tx:', tx.hash);
    await tx.wait();
  }
}

