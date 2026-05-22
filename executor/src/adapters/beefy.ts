import { ethers } from 'ethers';

const BEEFY_VAULT_ABI = [
  'function deposit(uint256 amount) external',
  'function withdraw(uint256 shares) external',
  'function getPricePerFullShare() external view returns (uint256)',
  'function balanceOf(address account) external view returns (uint256)',
];

export async function deposit(
  vaultAddress: string,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const vault = new ethers.Contract(vaultAddress, BEEFY_VAULT_ABI, signer);
  const tx = await vault.deposit(amount);
  return await tx.wait();
}

export async function withdraw(
  vaultAddress: string,
  shares: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const vault = new ethers.Contract(vaultAddress, BEEFY_VAULT_ABI, signer);
  const tx = await vault.withdraw(shares);
  return await tx.wait();
}
