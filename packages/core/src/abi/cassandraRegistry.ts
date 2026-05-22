/**
 * Manual ABI declaration for CassandraRegistry.
 * Will be replaced by the Foundry-generated ABI in Stage 04 after deployment.
 */
export const cassandraRegistryAbi = [
  {
    type: 'function',
    name: 'recordSignal',
    inputs: [
      { name: 'id', type: 'bytes32' },
      { name: 'attestationUID', type: 'bytes32' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'resolveSignal',
    inputs: [
      { name: 'id', type: 'bytes32' },
      { name: 'pnlBps', type: 'int32' },
    ],
    outputs: [],
    stateMutability: 'nonpayable',
  },
  {
    type: 'function',
    name: 'signals',
    inputs: [{ name: '', type: 'bytes32' }],
    outputs: [
      { name: 'attestationUID', type: 'bytes32' },
      { name: 'createdAt', type: 'uint64' },
      { name: 'resolvedAt', type: 'uint64' },
      { name: 'outcomePnlBps', type: 'int32' },
      { name: 'resolved', type: 'bool' },
    ],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'reputationScore',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'totalSignals',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'resolvedSignals',
    inputs: [],
    outputs: [{ name: '', type: 'uint256' }],
    stateMutability: 'view',
  },
  {
    type: 'function',
    name: 'cumulativePnlBps',
    inputs: [],
    outputs: [{ name: '', type: 'int256' }],
    stateMutability: 'view',
  },
  {
    type: 'event',
    name: 'SignalRecorded',
    inputs: [
      { name: 'id', type: 'bytes32', indexed: true },
      { name: 'attestationUID', type: 'bytes32', indexed: false },
      { name: 'timestamp', type: 'uint64', indexed: false },
    ],
  },
  {
    type: 'event',
    name: 'SignalResolved',
    inputs: [
      { name: 'id', type: 'bytes32', indexed: true },
      { name: 'pnlBps', type: 'int32', indexed: false },
      { name: 'timestamp', type: 'uint64', indexed: false },
    ],
  },
] as const;
