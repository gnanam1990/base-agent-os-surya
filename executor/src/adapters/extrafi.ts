import { ethers } from 'ethers';

const EXTRAFI_FARM_ABI = [
  'function deposit(uint256 poolId, uint256 amount) external',
  'function withdraw(uint256 poolId, uint256 amount) external',
  'function claim(uint256 poolId) external',
];

export async function openPosition(
  farmAddress: string,
  poolId: number,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const farm = new ethers.Contract(farmAddress, EXTRAFI_FARM_ABI, signer);
  const tx = await farm.deposit(poolId, amount);
  return await tx.wait();
}

export async function closePosition(
  farmAddress: string,
  poolId: number,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const farm = new ethers.Contract(farmAddress, EXTRAFI_FARM_ABI, signer);
  const tx = await farm.withdraw(poolId, amount);
  return await tx.wait();
}

export async function claimRewards(
  farmAddress: string,
  poolId: number,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const farm = new ethers.Contract(farmAddress, EXTRAFI_FARM_ABI, signer);
  const tx = await farm.claim(poolId);
  return await tx.wait();
}
