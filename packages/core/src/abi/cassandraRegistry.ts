/**
 * Foundry-generated ABI for CassandraRegistry (synced from out/CassandraRegistry.sol/CassandraRegistry.json).
 */
export const cassandraRegistryAbi = [
  {
    "type": "constructor",
    "inputs": [{ "name": "_agent", "type": "address", "internalType": "address" }],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "agent",
    "inputs": [],
    "outputs": [{ "name": "", "type": "address", "internalType": "address" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "cumulativePnlBps",
    "inputs": [],
    "outputs": [{ "name": "", "type": "int256", "internalType": "int256" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "lossCount",
    "inputs": [],
    "outputs": [{ "name": "", "type": "uint256", "internalType": "uint256" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "owner",
    "inputs": [],
    "outputs": [{ "name": "", "type": "address", "internalType": "address" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "recordSignal",
    "inputs": [
      { "name": "id", "type": "bytes32", "internalType": "bytes32" },
      { "name": "attestationUID", "type": "bytes32", "internalType": "bytes32" }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "renounceOwnership",
    "inputs": [],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "reputationScore",
    "inputs": [],
    "outputs": [{ "name": "", "type": "uint256", "internalType": "uint256" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "resolveSignal",
    "inputs": [
      { "name": "id", "type": "bytes32", "internalType": "bytes32" },
      { "name": "pnlBps", "type": "int32", "internalType": "int32" }
    ],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "resolvedSignals",
    "inputs": [],
    "outputs": [{ "name": "", "type": "uint256", "internalType": "uint256" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "setAgent",
    "inputs": [{ "name": "_agent", "type": "address", "internalType": "address" }],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "signals",
    "inputs": [{ "name": "", "type": "bytes32", "internalType": "bytes32" }],
    "outputs": [
      { "name": "attestationUID", "type": "bytes32", "internalType": "bytes32" },
      { "name": "createdAt", "type": "uint64", "internalType": "uint64" },
      { "name": "resolvedAt", "type": "uint64", "internalType": "uint64" },
      { "name": "outcomePnlBps", "type": "int32", "internalType": "int32" },
      { "name": "resolved", "type": "bool", "internalType": "bool" }
    ],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "totalSignals",
    "inputs": [],
    "outputs": [{ "name": "", "type": "uint256", "internalType": "uint256" }],
    "stateMutability": "view"
  },
  {
    "type": "function",
    "name": "transferOwnership",
    "inputs": [{ "name": "newOwner", "type": "address", "internalType": "address" }],
    "outputs": [],
    "stateMutability": "nonpayable"
  },
  {
    "type": "function",
    "name": "winCount",
    "inputs": [],
    "outputs": [{ "name": "", "type": "uint256", "internalType": "uint256" }],
    "stateMutability": "view"
  },
  {
    "type": "event",
    "name": "AgentUpdated",
    "inputs": [
      { "name": "previousAgent", "type": "address", "indexed": true, "internalType": "address" },
      { "name": "newAgent", "type": "address", "indexed": true, "internalType": "address" }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "OwnershipTransferred",
    "inputs": [
      { "name": "previousOwner", "type": "address", "indexed": true, "internalType": "address" },
      { "name": "newOwner", "type": "address", "indexed": true, "internalType": "address" }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "SignalRecorded",
    "inputs": [
      { "name": "id", "type": "bytes32", "indexed": true, "internalType": "bytes32" },
      { "name": "attestationUID", "type": "bytes32", "indexed": false, "internalType": "bytes32" },
      { "name": "timestamp", "type": "uint64", "indexed": false, "internalType": "uint64" }
    ],
    "anonymous": false
  },
  {
    "type": "event",
    "name": "SignalResolved",
    "inputs": [
      { "name": "id", "type": "bytes32", "indexed": true, "internalType": "bytes32" },
      { "name": "pnlBps", "type": "int32", "indexed": false, "internalType": "int32" },
      { "name": "timestamp", "type": "uint64", "indexed": false, "internalType": "uint64" }
    ],
    "anonymous": false
  },
  {
    "type": "error",
    "name": "NotAgent",
    "inputs": [{ "name": "caller", "type": "address", "internalType": "address" }]
  },
  {
    "type": "error",
    "name": "OwnableInvalidOwner",
    "inputs": [{ "name": "owner", "type": "address", "internalType": "address" }]
  },
  {
    "type": "error",
    "name": "OwnableUnauthorizedAccount",
    "inputs": [{ "name": "account", "type": "address", "internalType": "address" }]
  },
  {
    "type": "error",
    "name": "SignalAlreadyResolved",
    "inputs": [{ "name": "id", "type": "bytes32", "internalType": "bytes32" }]
  },
  {
    "type": "error",
    "name": "SignalExists",
    "inputs": [{ "name": "id", "type": "bytes32", "internalType": "bytes32" }]
  },
  {
    "type": "error",
    "name": "SignalUnknown",
    "inputs": [{ "name": "id", "type": "bytes32", "internalType": "bytes32" }]
  },
  {
    "type": "error",
    "name": "ZeroAddress",
    "inputs": []
  }
] as const;
