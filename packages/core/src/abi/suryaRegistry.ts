export const suryaRegistryAbi = [
  {
    type: 'function',
    name: 'setAgent',
    inputs: [{ name: 'agent', type: 'address' }],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'recordRebalance',
    inputs: [
      { name: 'strategyId', type: 'bytes32' },
      { name: 'venue', type: 'string' },
      { name: 'pool', type: 'address' },
      { name: 'amountUsd', type: 'uint256' },
      { name: 'aprBps', type: 'uint256' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'getStrategy',
    inputs: [{ name: 'strategyId', type: 'bytes32' }],
    outputs: [
      {
        type: 'tuple',
        components: [
          { name: 'user', type: 'address' },
          { name: 'totalCapitalUsd', type: 'uint256' },
          { name: 'riskTolerance', type: 'uint256' },
          { name: 'targetAprBps', type: 'uint256' },
          { name: 'active', type: 'bool' },
        ],
      },
    ],
    stateMutability: 'view',
  },
  {
    type: 'event',
    name: 'RebalanceRecorded',
    inputs: [
      { name: 'strategyId', type: 'bytes32', indexed: true },
      { name: 'venue', type: 'string', indexed: false },
      { name: 'pool', type: 'address', indexed: true },
      { name: 'amountUsd', type: 'uint256', indexed: false },
    ],
  },
] as const;
