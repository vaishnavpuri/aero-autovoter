import { ethers } from 'ethers';
import { config } from '../config';
import { getWallet } from './provider';
import { ERC20_ABI, REWARD_VOTING_ABI, ROUTER_ABI, VOTER_ABI, VOTING_ESCROW_ABI } from '../abis';
import { withSlippage } from '../utils/math';

export type PoolRewardSnapshot = {
  pool: string;
  gauge: string;
  bribe: string;
  fee: string;
  bribeTokens: string[];
  feeTokens: string[];
  aeroEquivalent: bigint; // estimated total AERO from all bribes+fees held in reward contracts
};

async function getTokenDecimals(token: string, wallet: ethers.Wallet): Promise<number> {
  const erc20 = new ethers.Contract(token, ERC20_ABI, wallet);
  try {
    return await erc20.decimals();
  } catch {
    return 18;
  }
}

async function getTokenBalanceOf(token: string, owner: string, wallet: ethers.Wallet): Promise<bigint> {
  const erc20 = new ethers.Contract(token, ERC20_ABI, wallet);
  try {
    return await erc20.balanceOf(owner);
  } catch {
    return 0n;
  }
}

async function amountsOutToAero(token: string, amount: bigint, wallet: ethers.Wallet): Promise<bigint> {
  if (amount === 0n) return 0n;
  if (token.toLowerCase() === config.aero.toLowerCase()) return amount;
  const router = new ethers.Contract(config.router, ROUTER_ABI, wallet);

  const tryPaths: string[][] = [];
  tryPaths.push([token, config.aero]);
  tryPaths.push([token, config.weth, config.aero]);
  tryPaths.push([token, config.usdc, config.aero]);
  if (config.usdbc && config.usdbc.trim().length > 0) {
    tryPaths.push([token, config.usdbc, config.aero]);
  }

  for (const path of tryPaths) {
    try {
      const amounts: bigint[] = await router.getAmountsOut(amount, path);
      if (amounts && amounts.length > 0) return amounts[amounts.length - 1];
    } catch {
      // try next path
    }
  }
  return 0n;
}

export async function snapshotPools(limit?: number): Promise<PoolRewardSnapshot[]> {
  const wallet = getWallet();
  const voter = new ethers.Contract(config.voter, VOTER_ABI, wallet);

  const total = Number(await voter.length());
  const max = limit ? Math.min(limit, total) : total;

  const results: PoolRewardSnapshot[] = [];
  for (let i = 0; i < max; i++) {
    const pool: string = await voter.pools(i);
    const gauge: string = await voter.gauges(pool);
    if (gauge === ethers.ZeroAddress) continue;
    const bribe: string = await voter.gaugeToBribe(gauge);
    const fee: string = await voter.gaugeToFees(gauge);

    // Read token lists from reward contracts
    const bribeCtr = new ethers.Contract(bribe, REWARD_VOTING_ABI, wallet);
    const feeCtr = new ethers.Contract(fee, REWARD_VOTING_ABI, wallet);

    const bribeLen = Number(await bribeCtr.rewardsListLength());
    const feeLen = Number(await feeCtr.rewardsListLength());
    const bribeTokens: string[] = [];
    const feeTokens: string[] = [];
    for (let j = 0; j < bribeLen; j++) bribeTokens.push(await bribeCtr.rewards(j));
    for (let j = 0; j < feeLen; j++) feeTokens.push(await feeCtr.rewards(j));

    // Estimate total AERO equivalent by summing balances of reward contracts
    let aeroEquivalent = 0n;

    for (const t of bribeTokens) {
      const bal = await getTokenBalanceOf(t, bribe, wallet);
      const out = await amountsOutToAero(t, bal, wallet);
      aeroEquivalent += out;
    }
    for (const t of feeTokens) {
      const bal = await getTokenBalanceOf(t, fee, wallet);
      const out = await amountsOutToAero(t, bal, wallet);
      aeroEquivalent += out;
    }

    results.push({ pool, gauge, bribe, fee, bribeTokens, feeTokens, aeroEquivalent });
  }
  // Sort by highest estimated AERO
  results.sort((a, b) => (a.aeroEquivalent < b.aeroEquivalent ? 1 : a.aeroEquivalent > b.aeroEquivalent ? -1 : 0));
  return results;
}

export async function chooseBestPool(limit?: number) {
  const snaps = await snapshotPools(limit);
  return snaps[0];
}

export async function chooseBestPoolWeighted(limit?: number) {
  const wallet = getWallet();
  const voter = new ethers.Contract(config.voter, VOTER_ABI, wallet);
  const escrow = new ethers.Contract(config.votingEscrow, VOTING_ESCROW_ABI, wallet);

  const myPower: bigint = await escrow.balanceOfNFT(config.veNftId).catch(() => 0n);
  const snaps = await snapshotPools(limit);
  if (snaps.length === 0) {
    throw new Error('No pools discovered from Voter');
  }

  let best = snaps[0];
  let bestExpectedForYou = -1n;

  for (const s of snaps) {
    const poolWeight: bigint = await voter.weights(s.pool).catch(() => 0n);
    const denom = poolWeight + myPower;
    const expectedForYou = denom > 0n ? (s.aeroEquivalent * myPower) / denom : s.aeroEquivalent;
    if (expectedForYou > bestExpectedForYou) {
      bestExpectedForYou = expectedForYou;
      best = s;
    }
  }
  return best;
}

