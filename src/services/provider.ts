import { ethers } from 'ethers';
import { config } from '../config';

let _provider: ethers.JsonRpcProvider | null = null;
let _wallet: ethers.Wallet | null = null;

export function getProvider(): ethers.JsonRpcProvider {
  if (_provider) return _provider;
  _provider = new ethers.JsonRpcProvider(config.baseRpcUrl, {
    chainId: 8453,
    name: 'base',
  });
  return _provider;
}

export function getWallet(): ethers.Wallet {
  if (_wallet) return _wallet;
  const provider = getProvider();
  _wallet = new ethers.Wallet(config.privateKey, provider);
  return _wallet;
}

