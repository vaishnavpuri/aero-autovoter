import { ethers } from 'ethers';

export function bn(num: string | number | bigint) {
  return ethers.toBigInt(num);
}

export function withSlippage(amount: bigint, bps: number): bigint {
  if (bps <= 0) return amount;
  return (amount * BigInt(10_000 - bps)) / BigInt(10_000);
}

export function daysToSeconds(days: number): number {
  return Math.floor(days * 24 * 60 * 60);
}

