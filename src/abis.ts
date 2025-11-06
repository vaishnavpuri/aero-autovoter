export const ERC20_ABI = [
  'function name() view returns (string)',
  'function symbol() view returns (string)',
  'function decimals() view returns (uint8)',
  'function totalSupply() view returns (uint256)',
  'function balanceOf(address) view returns (uint256)',
  'function allowance(address,address) view returns (uint256)',
  'function approve(address,uint256) returns (bool)',
  'function transfer(address,uint256) returns (bool)'
];

export const VOTER_ABI = [
  'function length() view returns (uint256)',
  'function pools(uint256) view returns (address)',
  'function gauges(address) view returns (address)',
  'function gaugeToBribe(address) view returns (address)',
  'function gaugeToFees(address) view returns (address)',
  'function weights(address) view returns (uint256)',
  'function reset(uint256 tokenId)',
  'function vote(uint256 tokenId, address[] pools, int256[] weights)',
  'function claimBribes(address[] bribes, address[][] tokens, uint256 tokenId)',
  'function claimFees(address[] fees, address[][] tokens, uint256 tokenId)'
];

// BribeVotingReward / FeesVotingReward have similar minimal interfaces we use
export const REWARD_VOTING_ABI = [
  'function rewardsListLength() view returns (uint256)',
  'function rewards(uint256) view returns (address)',
  'function earned(address token, uint256 tokenId) view returns (uint256)',
  'function getReward(uint256 tokenId, address[] tokens)'
];

export const VOTING_ESCROW_ABI = [
  'function balanceOfNFT(uint256 tokenId) view returns (uint256)',
  'function increase_amount(uint256 tokenId, uint256 value)',
  'function increase_unlock_time(uint256 tokenId, uint256 unlockTime)',
  'function locked(uint256 tokenId) view returns (int128 amount, uint256 end)'
];

export const ROUTER_ABI = [
  'function getAmountsOut(uint256 amountIn, address[] path) view returns (uint256[])',
  'function swapExactTokensForTokens(uint256 amountIn, uint256 amountOutMin, address[] path, address to, uint256 deadline) returns (uint256[])'
];

export const REWARDS_DISTRIBUTOR_ABI = [
  'function claim(uint256 tokenId)'
];

