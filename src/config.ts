import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const EnvSchema = z.object({
  BASE_RPC_URL: z.string().min(1),
  BASE_PRIVATE_KEY: z.string().min(1),
  VE_NFT_ID: z.string().min(1),

  VOTER_ADDRESS: z.string().min(1),
  VOTING_ESCROW_ADDRESS: z.string().min(1),
  AERO_ADDRESS: z.string().min(1),
  ROUTER_ADDRESS: z.string().min(1),
  REWARDS_DISTRIBUTOR_ADDRESS: z.string().min(1).optional().default(''),

  WETH_ADDRESS: z.string().min(1).default('0x4200000000000000000000000000000000000006'),
  USDC_ADDRESS: z.string().min(1).default('0x833589fCDd29fF5e4dB38B1f1cD7C28A4eE0e7bE'),
  USDBC_ADDRESS: z.string().default(''),

  SLIPPAGE_BPS: z.string().default('100'),
  MIN_AERO_TO_LOCK: z.string().default('0'),
  EXTEND_LOCK_IF_DAYS_LT: z.string().default('1277'),

  DRY_RUN: z.string().default('false'),
  LOG_LEVEL: z.string().default('info'),
  DATA_DIR: z.string().default('.data'),
  TZ: z.string().default('UTC'),
});

const parsed = EnvSchema.parse(process.env);

export const config = {
  baseRpcUrl: parsed.BASE_RPC_URL,
  privateKey: parsed.BASE_PRIVATE_KEY,
  veNftId: BigInt(parsed.VE_NFT_ID),
  voter: parsed.VOTER_ADDRESS,
  votingEscrow: parsed.VOTING_ESCROW_ADDRESS,
  aero: parsed.AERO_ADDRESS,
  router: parsed.ROUTER_ADDRESS,
  rewardsDistributor: parsed.REWARDS_DISTRIBUTOR_ADDRESS,
  weth: parsed.WETH_ADDRESS,
  usdc: parsed.USDC_ADDRESS,
  usdbc: parsed.USDBC_ADDRESS,
  slippageBps: Number(parsed.SLIPPAGE_BPS),
  minAeroToLock: parsed.MIN_AERO_TO_LOCK,
  extendLockIfDaysLt: Number(parsed.EXTEND_LOCK_IF_DAYS_LT),
  dryRun: parsed.DRY_RUN.toLowerCase() === 'true',
  logLevel: parsed.LOG_LEVEL,
  dataDir: parsed.DATA_DIR,
  timezone: parsed.TZ,
};

export type AppConfig = typeof config;

