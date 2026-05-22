// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title SuryaRegistry
/// @notice On-chain registry for yield strategies and rebalance records.
contract SuryaRegistry is Ownable {
    // ──────────────────────────────────────────────────────────────────────
    // Types
    // ──────────────────────────────────────────────────────────────────────

    struct Strategy {
        address user;
        bytes32 strategyHash;
        uint64 createdAt;
        uint64 lastRebalancedAt;
        bool active;
        uint32 maxRebalancesPerDay;
        uint32 rebalancesToday;
        uint64 lastResetDay;
    }

    struct Rebalance {
        bytes32 strategyId;
        uint64 timestamp;
        bytes32 txHash;
        int128 estimatedAprDeltaBps;
        bytes32 attestationUID;
    }

    // ──────────────────────────────────────────────────────────────────────
    // Storage
    // ──────────────────────────────────────────────────────────────────────

    mapping(bytes32 => Strategy) public strategies;
    mapping(bytes32 => Rebalance[]) public rebalances;
    address public agent;

    // ──────────────────────────────────────────────────────────────────────
    // Errors
    // ──────────────────────────────────────────────────────────────────────

    error NotOwner();
    error NotAgent();
    error StrategyInactive();
    error RateLimitExceeded();

    // ──────────────────────────────────────────────────────────────────────
    // Events
    // ──────────────────────────────────────────────────────────────────────

    event StrategyRegistered(bytes32 indexed strategyId, address indexed user, bytes32 strategyHash);
    event StrategyRevoked(bytes32 indexed strategyId);
    event Rebalanced(bytes32 indexed strategyId, bytes32 txHash, int128 estimatedAprDeltaBps);

    // ──────────────────────────────────────────────────────────────────────
    // Constructor
    // ──────────────────────────────────────────────────────────────────────

    /// @param _agent Address authorized to record rebalances.
    constructor(address _agent) Ownable(msg.sender) {
        agent = _agent;
    }

    // ──────────────────────────────────────────────────────────────────────
    // External — Owner only
    // ──────────────────────────────────────────────────────────────────────

    /// @notice Set the agent authorized to record rebalances.
    /// @param _agent New agent address.
    function setAgent(address _agent) external onlyOwner {
        agent = _agent;
    }

    // ──────────────────────────────────────────────────────────────────────
    // External — Strategy owner
    // ──────────────────────────────────────────────────────────────────────

    /// @notice Register a new yield strategy.
    /// @param _strategyHash Hash of the off-chain strategy metadata.
    /// @param _maxRebalancesPerDay Maximum rebalances allowed per day.
    function registerStrategy(bytes32 _strategyHash, uint32 _maxRebalancesPerDay) external {
        bytes32 strategyId = keccak256(abi.encodePacked(msg.sender, _strategyHash, block.timestamp));

        strategies[strategyId] = Strategy({
            user: msg.sender,
            strategyHash: _strategyHash,
            createdAt: uint64(block.timestamp),
            lastRebalancedAt: 0,
            active: true,
            maxRebalancesPerDay: _maxRebalancesPerDay,
            rebalancesToday: 0,
            lastResetDay: uint64(block.timestamp / 1 days)
        });

        emit StrategyRegistered(strategyId, msg.sender, _strategyHash);
    }

    /// @notice Revoke a strategy. Only the strategy owner can call.
    /// @param _strategyId The strategy to revoke.
    function revokeStrategy(bytes32 _strategyId) external {
        Strategy storage s = strategies[_strategyId];
        if (msg.sender != s.user) revert NotOwner();
        s.active = false;
        emit StrategyRevoked(_strategyId);
    }

    // ──────────────────────────────────────────────────────────────────────
    // External — Agent only
    // ──────────────────────────────────────────────────────────────────────

    /// @notice Record a rebalance event for a strategy.
    /// @param _strategyId The strategy that was rebalanced.
    /// @param _txHash Hash of the rebalance transaction.
    /// @param _estimatedAprDeltaBps Estimated change in APR (basis points).
    /// @param _attestationUID EAS attestation UID for this rebalance.
    function recordRebalance(
        bytes32 _strategyId,
        bytes32 _txHash,
        int128 _estimatedAprDeltaBps,
        bytes32 _attestationUID
    ) external {
        if (msg.sender != agent) revert NotAgent();

        Strategy storage s = strategies[_strategyId];
        if (!s.active) revert StrategyInactive();

        // Rate limit: reset daily counter if new day
        uint64 today = uint64(block.timestamp / 1 days);
        if (today > s.lastResetDay) {
            s.rebalancesToday = 0;
            s.lastResetDay = today;
        }

        if (s.rebalancesToday >= s.maxRebalancesPerDay) revert RateLimitExceeded();

        s.rebalancesToday++;
        s.lastRebalancedAt = uint64(block.timestamp);

        rebalances[_strategyId].push(Rebalance({
            strategyId: _strategyId,
            timestamp: uint64(block.timestamp),
            txHash: _txHash,
            estimatedAprDeltaBps: _estimatedAprDeltaBps,
            attestationUID: _attestationUID
        }));

        emit Rebalanced(_strategyId, _txHash, _estimatedAprDeltaBps);
    }

    // ──────────────────────────────────────────────────────────────────────
    // View
    // ──────────────────────────────────────────────────────────────────────

    /// @notice Get the number of rebalances recorded for a strategy.
    /// @param _strategyId The strategy to query.
    /// @return The count of rebalances.
    function getRebalanceCount(bytes32 _strategyId) external view returns (uint256) {
        return rebalances[_strategyId].length;
    }
}
