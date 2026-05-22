import { ethers } from 'ethers';

const AERODROME_ROUTER = '0xcF77a3Ba9A5CA399B7c97c74d54e5b1Beb874E43';

const ROUTER_ABI = [
  'function addLiquidity(address tokenA, address tokenB, bool stable, uint256 amountADesired, uint256 amountBDesired, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline) external returns (uint256 amountA, uint256 amountB, uint256 liquidity)',
  'function removeLiquidity(address tokenA, address tokenB, bool stable, uint256 liquidity, uint256 amountAMin, uint256 amountBMin, address to, uint256 deadline) external returns (uint256 amountA, uint256 amountB)',
];

export async function addLiquidity(
  pool: string,
  tokenA: string,
  tokenB: string,
  stable: boolean,
  amountA: bigint,
  amountB: bigint,
  slippageBps: number,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const router = new ethers.Contract(AERODROME_ROUTER, ROUTER_ABI, signer);
  const deadline = Math.floor(Date.now() / 1000) + 3600;
  const minA = (amountA * BigInt(10000 - slippageBps)) / 10000n;
  const minB = (amountB * BigInt(10000 - slippageBps)) / 10000n;

  const tx = await router.addLiquidity(
    tokenA, tokenB, stable,
    amountA, amountB,
    minA, minB,
    await signer.getAddress(),
    deadline
  );
  return await tx.wait();
}

export async function removeLiquidity(
  pool: string,
  tokenA: string,
  tokenB: string,
  stable: boolean,
  lpAmount: bigint,
  slippageBps: number,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const router = new ethers.Contract(AERODROME_ROUTER, ROUTER_ABI, signer);
  const deadline = Math.floor(Date.now() / 1000) + 3600;

  const tx = await router.removeLiquidity(
    tokenA, tokenB, stable,
    lpAmount,
    0n, 0n,
    await signer.getAddress(),
    deadline
  );
  return await tx.wait();
}
