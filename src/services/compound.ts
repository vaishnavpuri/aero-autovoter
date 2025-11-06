import { ethers } from 'ethers';
import { config } from '../config';
import { getWallet } from './provider';
import { ERC20_ABI, ROUTER_ABI, VOTING_ESCROW_ABI } from '../abis';
import { withSlippage, daysToSeconds } from '../utils/math';

async function approveIfNeeded(token: string, spender: string, amount: bigint, wallet: ethers.Wallet) {
  const erc20 = new ethers.Contract(token, ERC20_ABI, wallet);
  const allowance: bigint = await erc20.allowance(wallet.address, spender);
  if (allowance >= amount) return;
  if (config.dryRun) {
    console.log(`[DRY_RUN] Approve ${spender} to spend ${amount} of ${token}`);
  } else {
    const tx = await erc20.approve(spender, amount);
    console.log('Approve tx:', tx.hash);
    await tx.wait();
  }
}

async function tokenBalance(token: string, wallet: ethers.Wallet): Promise<bigint> {
  const erc20 = new ethers.Contract(token, ERC20_ABI, wallet);
  return erc20.balanceOf(wallet.address);
}

async function decimalsOf(token: string, wallet: ethers.Wallet): Promise<number> {
  const erc20 = new ethers.Contract(token, ERC20_ABI, wallet);
  try { return await erc20.decimals(); } catch { return 18; }
}

export async function swapAllToAero(tokens: string[]) {
  const wallet = getWallet();
  const router = new ethers.Contract(config.router, ROUTER_ABI, wallet);
  const now = Math.floor(Date.now() / 1000);
  let totalAeroOut = 0n;

  for (const token of tokens) {
    if (token.toLowerCase() === config.aero.toLowerCase()) continue;
    const bal = await tokenBalance(token, wallet);
    if (bal === 0n) continue;

    const pathCandidates: string[][] = [
      [token, config.aero],
      [token, config.weth, config.aero],
      [token, config.usdc, config.aero],
    ];
    if (config.usdbc && config.usdbc.trim().length > 0) {
      pathCandidates.push([token, config.usdbc, config.aero]);
    }

    let path: string[] | null = null;
    let expected: bigint = 0n;
    for (const p of pathCandidates) {
      try {
        const out: bigint[] = await router.getAmountsOut(bal, p);
        expected = out[out.length - 1];
        if (expected > 0n) { path = p; break; }
      } catch {}
    }
    if (!path || expected === 0n) {
      console.log(`Skip swap for token ${token} (no path)`);
      continue;
    }

    const minOut = withSlippage(expected, config.slippageBps);
    await approveIfNeeded(token, config.router, bal, wallet);

    if (config.dryRun) {
      console.log(`[DRY_RUN] Swap ${bal} ${token} -> min ${minOut} AERO via ${path.join('->')}`);
      totalAeroOut += minOut;
    } else {
      const tx = await router.swapExactTokensForTokens(
        bal,
        minOut,
        path,
        wallet.address,
        BigInt(now + 600)
      );
      console.log('Swap tx:', tx.hash);
      const receipt = await tx.wait();
      // We could parse actual amounts from events, but we keep it simple
      totalAeroOut += minOut;
    }
  }
  return totalAeroOut;
}

export async function lockAllAeroAndMaybeExtend() {
  const wallet = getWallet();
  const aero = new ethers.Contract(config.aero, ERC20_ABI, wallet);
  const escrow = new ethers.Contract(config.votingEscrow, VOTING_ESCROW_ABI, wallet);
  const bal: bigint = await aero.balanceOf(wallet.address);

  if (bal < BigInt(config.minAeroToLock)) {
    console.log(`AERO balance ${bal} < min to lock; skipping.`);
    return;
  }

  await approveIfNeeded(config.aero, config.votingEscrow, bal, wallet);

  if (config.dryRun) {
    console.log(`[DRY_RUN] increase_amount tokenId=${config.veNftId} amount=${bal}`);
  } else {
    const tx = await escrow.increase_amount(config.veNftId, bal);
    console.log('Increase lock tx:', tx.hash);
    await tx.wait();
  }

  if (config.extendLockIfDaysLt > 0) {
    const locked = await escrow.locked(config.veNftId);
    const now = Math.floor(Date.now() / 1000);
    const remaining = Number(locked.end) - now;
    const remainingDays = Math.floor(remaining / 86400);
    if (remainingDays < config.extendLockIfDaysLt) {
      // set to ~4 years from now
      const target = now + daysToSeconds(1460); // ~4 years
      if (config.dryRun) {
        console.log(`[DRY_RUN] increase_unlock_time tokenId=${config.veNftId} unlockTime=${target}`);
      } else {
        const tx2 = await escrow.increase_unlock_time(config.veNftId, BigInt(target));
        console.log('Extend lock tx:', tx2.hash);
        await tx2.wait();
      }
    }
  }
}

