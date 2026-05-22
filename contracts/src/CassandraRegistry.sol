// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title CassandraRegistry
/// @author Gnanam (kRATOS)
/// @notice On-chain registry of Cassandra signals and their resolutions.
contract CassandraRegistry is Ownable {
    struct SignalMeta {
        bytes32 attestationUID;
        uint64 createdAt;
        uint64 resolvedAt;
        int32 outcomePnlBps;
        bool resolved;
    }

    mapping(bytes32 => SignalMeta) public signals;
    address public agent;
    uint256 public totalSignals;
    uint256 public resolvedSignals;
    int256 public cumulativePnlBps;
    uint256 public winCount;
    uint256 public lossCount;

    error SignalExists(bytes32 id);
    error SignalUnknown(bytes32 id);
    error SignalAlreadyResolved(bytes32 id);
    error NotAgent(address caller);
    error ZeroAddress();

    event SignalRecorded(bytes32 indexed id, bytes32 attestationUID, uint64 timestamp);
    event SignalResolved(bytes32 indexed id, int32 pnlBps, uint64 timestamp);
    event AgentUpdated(address indexed previousAgent, address indexed newAgent);

    constructor(address _agent) Ownable(msg.sender) {
        if (_agent == address(0)) revert ZeroAddress();
        agent = _agent;
        emit AgentUpdated(address(0), _agent);
    }

    modifier onlyAgent() {
        if (msg.sender != agent) revert NotAgent(msg.sender);
        _;
    }

    function setAgent(address _agent) external onlyOwner {
        if (_agent == address(0)) revert ZeroAddress();
        emit AgentUpdated(agent, _agent);
        agent = _agent;
    }

    function recordSignal(bytes32 id, bytes32 attestationUID) external onlyAgent {
        if (signals[id].createdAt != 0) revert SignalExists(id);
        signals[id] = SignalMeta({
            attestationUID: attestationUID,
            createdAt: uint64(block.timestamp),
            resolvedAt: 0,
            outcomePnlBps: 0,
            resolved: false
        });
        unchecked { totalSignals++; }
        emit SignalRecorded(id, attestationUID, uint64(block.timestamp));
    }

    function resolveSignal(bytes32 id, int32 pnlBps) external onlyAgent {
        SignalMeta storage s = signals[id];
        if (s.createdAt == 0) revert SignalUnknown(id);
        if (s.resolved) revert SignalAlreadyResolved(id);
        s.resolved = true;
        s.resolvedAt = uint64(block.timestamp);
        s.outcomePnlBps = pnlBps;
        cumulativePnlBps += int256(pnlBps);
        unchecked {
            resolvedSignals++;
            if (pnlBps > 0) winCount++;
            else if (pnlBps < 0) lossCount++;
        }
        emit SignalResolved(id, pnlBps, uint64(block.timestamp));
    }

    /// @notice Reputation score in basis points (0-10000).
    /// Returns 0 if fewer than 10 signals have been resolved.
    function reputationScore() external view returns (uint256) {
        if (resolvedSignals < 10) return 0;
        uint256 totalDecided = winCount + lossCount;
        if (totalDecided == 0) return 0;
        uint256 bps = (winCount * 10000) / totalDecided;
        return bps > 10000 ? 10000 : bps;
    }
}
