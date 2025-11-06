# Aerodrome veAERO Auto-Voter & Auto-Compounder (Base)

This script automates weekly pool selection, voting, claiming (fees/bribes/rebase), swapping to AERO, and compounding into your existing veAERO lock on Base.

## Quick Start

1) Copy env template and fill in values:

```bash
cp ENV.example .env
```

Edit `.env` with your Base RPC, private key, and veNFT ID. Verify all addresses.

2) Install deps:

```bash
npm install
```

3) Run scheduler (UTC):

```bash
npm start
```

- Votes: Wednesdays 22:00 UTC
- Claim+Compound: Thursdays 01:30 UTC

4) One-off runs:

```bash
# Run vote immediately
npm run vote-now

# Run claim+compound immediately
npm run claim-compound-now
```

## Notes
- Addresses shipped here are community-sourced; verify on BaseScan before use.
- Set `DRY_RUN=true` in `.env` to simulate without sending transactions.
- The script stores lightweight state under `.data` (last voted pool).
- Swaps use Aerodrome Router. Slippage set via `SLIPPAGE_BPS` (default 1%).
- Optional: auto-extend lock if remaining time < `EXTEND_LOCK_IF_DAYS_LT`.


