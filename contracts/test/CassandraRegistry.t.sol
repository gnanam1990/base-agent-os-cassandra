// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {CassandraRegistry} from "../src/CassandraRegistry.sol";

contract CassandraRegistryTest is Test {
    CassandraRegistry registry;
    address owner = address(0xABCD);
    address agent = address(0x1234);
    address attacker = address(0xBAD);

    function setUp() public {
        vm.prank(owner);
        registry = new CassandraRegistry(agent);
    }

    function test_constructor_setsAgent() public view {
        assertEq(registry.agent(), agent);
        assertEq(registry.owner(), owner);
    }

    function test_constructor_zeroAgent_reverts() public {
        vm.expectRevert(CassandraRegistry.ZeroAddress.selector);
        new CassandraRegistry(address(0));
    }

    function test_setAgent_byOwner_updates() public {
        address newAgent = address(0x5678);
        vm.prank(owner);
        vm.expectEmit(true, true, false, false);
        emit CassandraRegistry.AgentUpdated(agent, newAgent);
        registry.setAgent(newAgent);
        assertEq(registry.agent(), newAgent);
    }

    function test_setAgent_byNonOwner_reverts() public {
        vm.prank(attacker);
        vm.expectRevert();
        registry.setAgent(address(0x5678));
    }

    function test_recordSignal_happyPath() public {
        bytes32 id = keccak256("signal-1");
        bytes32 attUID = keccak256("att-1");
        vm.prank(agent);
        registry.recordSignal(id, attUID);
        (bytes32 a, uint64 createdAt,,,) = registry.signals(id);
        assertEq(a, attUID);
        assertGt(createdAt, 0);
        assertEq(registry.totalSignals(), 1);
    }

    function test_recordSignal_duplicate_reverts() public {
        bytes32 id = keccak256("signal-1");
        bytes32 attUID = keccak256("att-1");
        vm.startPrank(agent);
        registry.recordSignal(id, attUID);
        vm.expectRevert(abi.encodeWithSelector(CassandraRegistry.SignalExists.selector, id));
        registry.recordSignal(id, attUID);
        vm.stopPrank();
    }

    function test_recordSignal_nonAgent_reverts() public {
        bytes32 id = keccak256("signal-1");
        vm.prank(attacker);
        vm.expectRevert(abi.encodeWithSelector(CassandraRegistry.NotAgent.selector, attacker));
        registry.recordSignal(id, bytes32(0));
    }

    function test_recordSignal_emitsEvent() public {
        bytes32 id = keccak256("signal-1");
        bytes32 attUID = keccak256("att-1");
        vm.prank(agent);
        vm.expectEmit(true, false, false, true);
        emit CassandraRegistry.SignalRecorded(id, attUID, uint64(block.timestamp));
        registry.recordSignal(id, attUID);
    }

    function test_resolveSignal_win() public {
        bytes32 id = keccak256("signal-1");
        vm.startPrank(agent);
        registry.recordSignal(id, bytes32(0));
        registry.resolveSignal(id, 10000);
        vm.stopPrank();
        (, , uint64 resolvedAt, int32 pnl, bool resolved) = registry.signals(id);
        assertTrue(resolved);
        assertGt(resolvedAt, 0);
        assertEq(pnl, 10000);
        assertEq(registry.winCount(), 1);
        assertEq(registry.lossCount(), 0);
        assertEq(registry.cumulativePnlBps(), 10000);
    }

    function test_resolveSignal_loss() public {
        bytes32 id = keccak256("signal-1");
        vm.startPrank(agent);
        registry.recordSignal(id, bytes32(0));
        registry.resolveSignal(id, -10000);
        vm.stopPrank();
        assertEq(registry.winCount(), 0);
        assertEq(registry.lossCount(), 1);
        assertEq(registry.cumulativePnlBps(), -10000);
    }

    function test_resolveSignal_zero_neitherWinNorLoss() public {
        bytes32 id = keccak256("signal-1");
        vm.startPrank(agent);
        registry.recordSignal(id, bytes32(0));
        registry.resolveSignal(id, 0);
        vm.stopPrank();
        assertEq(registry.winCount(), 0);
        assertEq(registry.lossCount(), 0);
        assertEq(registry.resolvedSignals(), 1);
    }

    function test_resolveSignal_unknown_reverts() public {
        bytes32 id = keccak256("missing");
        vm.prank(agent);
        vm.expectRevert(abi.encodeWithSelector(CassandraRegistry.SignalUnknown.selector, id));
        registry.resolveSignal(id, 0);
    }

    function test_resolveSignal_alreadyResolved_reverts() public {
        bytes32 id = keccak256("signal-1");
        vm.startPrank(agent);
        registry.recordSignal(id, bytes32(0));
        registry.resolveSignal(id, 100);
        vm.expectRevert(abi.encodeWithSelector(CassandraRegistry.SignalAlreadyResolved.selector, id));
        registry.resolveSignal(id, 200);
        vm.stopPrank();
    }

    function test_reputationScore_belowThreshold_returnsZero() public {
        vm.startPrank(agent);
        for (uint256 i = 0; i < 9; i++) {
            bytes32 id = keccak256(abi.encode(i));
            registry.recordSignal(id, bytes32(0));
            registry.resolveSignal(id, 10000);
        }
        vm.stopPrank();
        assertEq(registry.reputationScore(), 0);
    }

    function test_reputationScore_atThreshold_computes() public {
        vm.startPrank(agent);
        for (uint256 i = 0; i < 10; i++) {
            bytes32 id = keccak256(abi.encode(i));
            registry.recordSignal(id, bytes32(0));
            registry.resolveSignal(id, i < 6 ? int32(10000) : int32(-10000));
        }
        vm.stopPrank();
        // 6 wins out of 10 decided = 6000 bps
        assertEq(registry.reputationScore(), 6000);
    }

    function test_reputationScore_allWins_returnsTenThousand() public {
        vm.startPrank(agent);
        for (uint256 i = 0; i < 15; i++) {
            bytes32 id = keccak256(abi.encode(i));
            registry.recordSignal(id, bytes32(0));
            registry.resolveSignal(id, 10000);
        }
        vm.stopPrank();
        assertEq(registry.reputationScore(), 10000);
    }
}
