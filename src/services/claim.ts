import { ethers } from 'ethers';
import { config } from '../config';
import { getWallet } from './provider';
import { VOTER_ABI } from '../abis';

export async function claimBribesAndFees(
  bribeAddress: string,
  bribeTokens: string[],
  feeAddress: string,
  feeTokens: string[]
) {
  const wallet = getWallet();
  const voter = new ethers.Contract(config.voter, VOTER_ABI, wallet);

  if (bribeTokens.length > 0) {
    if (config.dryRun) {
      console.log(`[DRY_RUN] Would claim bribes from ${bribeAddress} tokens=${bribeTokens.length}`);
    } else {
      const tx = await voter.claimBribes([bribeAddress], [bribeTokens], config.veNftId);
      console.log('Claim bribes tx:', tx.hash);
      await tx.wait();
    }
  } else {
    console.log('No bribe tokens to claim.');
  }

  if (feeTokens.length > 0) {
    if (config.dryRun) {
      console.log(`[DRY_RUN] Would claim fees from ${feeAddress} tokens=${feeTokens.length}`);
    } else {
      const tx = await voter.claimFees([feeAddress], [feeTokens], config.veNftId);
      console.log('Claim fees tx:', tx.hash);
      await tx.wait();
    }
  } else {
    console.log('No fee tokens to claim.');
  }
}

