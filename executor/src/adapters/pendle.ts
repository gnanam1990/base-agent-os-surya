import { ethers } from 'ethers';

const PENDLE_ROUTER = '0x888888888889758F76e7103c6CbF23ABbF58F946';

const PENDLE_ABI = [
  'function swapExactTokensForYt(address market, uint256 exactInput, uint256 minYtOut, bytes data) external returns (uint256, uint256)',
  'function redeemPyToToken(address market, uint256 netPyIn, uint256 minTokenOut) external returns (uint256)',
];

export async function swapForYT(
  market: string,
  amount: bigint,
  minOut: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const router = new ethers.Contract(PENDLE_ROUTER, PENDLE_ABI, signer);
  const tx = await router.swapExactTokensForYt(
    market,
    amount,
    minOut,
    '0x'
  );
  return await tx.wait();
}

export async function redeemPY(
  market: string,
  netPyIn: bigint,
  minTokenOut: bigint,
  signer: ethers.Signer
): Promise<ethers.TransactionReceipt> {
  const router = new ethers.Contract(PENDLE_ROUTER, PENDLE_ABI, signer);
  const tx = await router.redeemPyToToken(
    market,
    netPyIn,
    minTokenOut
  );
  return await tx.wait();
}
