// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {SuryaRegistry} from "../src/SuryaRegistry.sol";

contract SuryaRegistryTest is Test {
    SuryaRegistry public registry;

    address public owner = address(this);
    address public agent = address(0xA9E);
    address public user1 = address(0xB0B);
    address public user2 = address(0xC0C);

    bytes32 public constant STRATEGY_HASH = keccak256("test-strategy");
    bytes32 public constant TX_HASH = keccak256("tx-hash");
    bytes32 public constant ATTESTATION_UID = keccak256("attestation");

    function setUp() public {
        registry = new SuryaRegistry(agent);
    }

    // ──────────────────────────────────────────────────────────────────────
    // Constructor & Access Tests (03d)
    // ──────────────────────────────────────────────────────────────────────

    function test_constructor_setsAgent() public view {
        assertEq(registry.agent(), agent);
    }

    function test_constructor_setsOwner() public view {
        assertEq(registry.owner(), owner);
    }

    function test_setAgent_byOwner_succeeds() public {
        address newAgent = address(0xD0D);
        registry.setAgent(newAgent);
        assertEq(registry.agent(), newAgent);
    }

    function test_setAgent_byNonOwner_reverts() public {
        vm.prank(user1);
        vm.expectRevert(abi.encodeWithSignature("OwnableUnauthorizedAccount(address)", user1));
        registry.setAgent(address(0xD0D));
    }

    // ──────────────────────────────────────────────────────────────────────
    // State Mutation Tests (03e)
    // ──────────────────────────────────────────────────────────────────────

    function test_registerStrategy_succeeds() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        // Verify strategy was created (we can't directly access the mapping key without knowing it)
        // But we can verify events
    }

    function test_registerStrategy_emitsEvent() public {
        bytes32 expectedStrategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.prank(user1);
        vm.expectEmit(true, true, false, true);
        emit SuryaRegistry.StrategyRegistered(expectedStrategyId, user1, STRATEGY_HASH);
        registry.registerStrategy(STRATEGY_HASH, 5);
    }

    function test_revokeStrategy_byOwner_succeeds() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        // We need to get the strategyId - since it's deterministic based on sender, hash, timestamp
        // Let's compute it
        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.prank(user1);
        registry.revokeStrategy(strategyId);

        // Verify the strategy is no longer active
        (, , , , bool active, , , ) = registry.strategies(strategyId);
        assertFalse(active);
    }

    function test_revokeStrategy_byNonOwner_reverts() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.prank(user2);
        vm.expectRevert(SuryaRegistry.NotOwner.selector);
        registry.revokeStrategy(strategyId);
    }

    function test_recordRebalance_byAgent_succeeds() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.prank(agent);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);

        // Verify rebalance count
        assertEq(registry.getRebalanceCount(strategyId), 1);
    }

    function test_recordRebalance_byNonAgent_reverts() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.prank(user1);
        vm.expectRevert(SuryaRegistry.NotAgent.selector);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);
    }

    function test_recordRebalance_inactiveStrategy_reverts() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        // Revoke strategy
        vm.prank(user1);
        registry.revokeStrategy(strategyId);

        // Try to record rebalance
        vm.prank(agent);
        vm.expectRevert(SuryaRegistry.StrategyInactive.selector);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);
    }

    function test_recordRebalance_rateLimitExceeded_reverts() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 1); // max 1 rebalance per day

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        // First rebalance succeeds
        vm.prank(agent);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);

        // Second rebalance should fail
        vm.prank(agent);
        vm.expectRevert(SuryaRegistry.RateLimitExceeded.selector);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);
    }

    function test_recordRebalance_emitsEvent() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.prank(agent);
        vm.expectEmit(true, false, false, true);
        emit SuryaRegistry.Rebalanced(strategyId, TX_HASH, 50);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);
    }

    function test_recordRebalance_multipleRebalances() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 10);

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        vm.startPrank(agent);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);
        registry.recordRebalance(strategyId, keccak256("tx2"), 30, keccak256("att2"));
        registry.recordRebalance(strategyId, keccak256("tx3"), 20, keccak256("att3"));
        vm.stopPrank();

        assertEq(registry.getRebalanceCount(strategyId), 3);
    }

    // ──────────────────────────────────────────────────────────────────────
    // View Function & Edge Case Tests (03f)
    // ──────────────────────────────────────────────────────────────────────

    function test_getRebalanceCount_emptyStrategy_returnsZero() public view {
        bytes32 fakeStrategyId = keccak256("nonexistent");
        assertEq(registry.getRebalanceCount(fakeStrategyId), 0);
    }

    function test_rateLimit_resetsDaily() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 1); // max 1 per day

        bytes32 strategyId = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));

        // Use up the daily limit
        vm.prank(agent);
        registry.recordRebalance(strategyId, TX_HASH, 50, ATTESTATION_UID);

        // Advance to next day
        vm.warp(block.timestamp + 1 days);

        // Should succeed now
        vm.prank(agent);
        registry.recordRebalance(strategyId, keccak256("tx2"), 30, keccak256("att2"));

        assertEq(registry.getRebalanceCount(strategyId), 2);
    }

    function test_multipleUsers_independent() public {
        vm.prank(user1);
        registry.registerStrategy(STRATEGY_HASH, 5);

        vm.prank(user2);
        registry.registerStrategy(keccak256("other-strategy"), 3);

        // Both should work independently
        bytes32 strategyId1 = keccak256(abi.encodePacked(user1, STRATEGY_HASH, block.timestamp));
        bytes32 strategyId2 = keccak256(abi.encodePacked(user2, keccak256("other-strategy"), block.timestamp));

        vm.prank(agent);
        registry.recordRebalance(strategyId1, TX_HASH, 50, ATTESTATION_UID);

        vm.prank(agent);
        registry.recordRebalance(strategyId2, keccak256("tx2"), 30, keccak256("att2"));

        assertEq(registry.getRebalanceCount(strategyId1), 1);
        assertEq(registry.getRebalanceCount(strategyId2), 1);
    }
}
