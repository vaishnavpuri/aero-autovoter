import cron from 'node-cron';
import { config } from './config';
import { chooseBestPoolWeighted } from './services/data';
import { castVoteForPool } from './services/vote';
import { claimBribesAndFees } from './services/claim';
import { claimRebaseIfConfigured } from './services/rebase';
import { lockAllAeroAndMaybeExtend, swapAllToAero } from './services/compound';

async function chooseAndVote() {
  console.log('Choosing best pool to vote...');
  const best = await chooseBestPoolWeighted();
  console.log(`Best pool: ${best.pool} (est AERO/week: ${best.aeroEquivalent})`);
  await castVoteForPool(best.pool, true);
}

async function claimAndCompound() {
  console.log('Fetching best pool snapshot for claim...');
  const best = await chooseBestPoolWeighted();
  console.log(`Claiming bribes/fees for pool: ${best.pool}`);
  await claimBribesAndFees(best.bribe, best.bribeTokens, best.fee, best.feeTokens);
  console.log('Claiming rebase if configured...');
  await claimRebaseIfConfigured();

  // Gather tokens we might hold now: claimed bribe/fee tokens plus AERO
  const uniqueTokens = Array.from(new Set([...best.bribeTokens, ...best.feeTokens, config.aero]));
  console.log('Swapping rewards to AERO...');
  await swapAllToAero(uniqueTokens);

  console.log('Locking AERO and extending if needed...');
  await lockAllAeroAndMaybeExtend();
}

async function main() {
  const cmd = process.argv[2];
  if (cmd === 'vote') {
    await chooseAndVote();
    return;
  }
  if (cmd === 'claim-compound') {
    await claimAndCompound();
    return;
  }

  console.log('Starting scheduler in timezone:', config.timezone);
  // Wednesdays 22:00 UTC
  cron.schedule('0 22 * * 3', async () => {
    try { await chooseAndVote(); } catch (e) { console.error('vote job error', e); }
  }, { timezone: config.timezone });

  // Thursdays 01:30 UTC
  cron.schedule('30 1 * * 4', async () => {
    try { await claimAndCompound(); } catch (e) { console.error('claim+compound job error', e); }
  }, { timezone: config.timezone });

  console.log('Jobs scheduled. Press Ctrl+C to exit.');
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});

