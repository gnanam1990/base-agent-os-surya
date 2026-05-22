import { ethers } from 'ethers';

const AAVE_POOL = '0xA238Dd80C259a72e81d7e4664a9801593F98d1c5';

const AAVE_ABI = [
  'function supply(address asset, uint256 amount, address onBehalfOf, uint16 referralCode) external',
  'function withdraw(address asset, uint256 amount, address to) external returns (uint256)',
];

export async function supply(
  asset: string,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const pool = new ethers.Contract(AAVE_POOL, AAVE_ABI, signer);
  const tx = await pool.supply(
    asset,
    amount,
    await signer.getAddress(),
    0
  );
  return await tx.wait();
}

export async function withdraw(
  asset: string,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const pool = new ethers.Contract(AAVE_POOL, AAVE_ABI, signer);
  const tx = await pool.withdraw(
    asset,
    amount,
    await signer.getAddress()
  );
  return await tx.wait();
}
