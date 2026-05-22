import { ethers } from 'ethers';

const MORPHO_BLUE = '0xBBBBBbbBBb9cC5e90e3b3Af64bdAF62C37EEFFCb';

const MORPHO_ABI = [
  'function supply(bytes32 id, uint256 assets, uint256 shares, address onBehalf, bytes data) external',
  'function withdraw(bytes32 id, uint256 assets, uint256 shares, address onBehalf) external',
];

export async function deposit(
  marketId: string,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const morpho = new ethers.Contract(MORPHO_BLUE, MORPHO_ABI, signer);
  const tx = await morpho.supply(
    marketId,
    amount,
    0n,
    await signer.getAddress(),
    '0x'
  );
  return await tx.wait();
}

export async function withdraw(
  marketId: string,
  amount: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const morpho = new ethers.Contract(MORPHO_BLUE, MORPHO_ABI, signer);
  const tx = await morpho.withdraw(
    marketId,
    amount,
    0n,
    await signer.getAddress()
  );
  return await tx.wait();
}
