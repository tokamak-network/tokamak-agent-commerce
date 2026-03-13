// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./IdentityRegistry.sol";

/**
 * @title ReputationRegistry
 * @notice Simplified ERC-8004 Reputation Registry (PoC version).
 *         Allows clients to submit structured feedback for registered agents.
 */
contract ReputationRegistry {
    struct Feedback {
        address client;
        int128 value;
        string tag1;
        string tag2;
        uint256 timestamp;
    }

    IdentityRegistry public immutable identityRegistry;

    // agentId => list of feedback entries
    mapping(uint256 => Feedback[]) private _feedbacks;

    event NewFeedback(
        uint256 indexed agentId,
        address indexed client,
        int128 value,
        string tag1,
        string tag2
    );

    constructor(address _identityRegistry) {
        identityRegistry = IdentityRegistry(_identityRegistry);
    }

    /**
     * @notice Submit feedback for an agent.
     * @dev The caller must not be the owner of the agent NFT (no self-feedback).
     */
    function giveFeedback(
        uint256 agentId,
        int128 value,
        string calldata tag1,
        string calldata tag2
    ) external {
        // Ensure the agent exists (ownerOf reverts for non-existent tokens)
        address agentOwner = identityRegistry.ownerOf(agentId);
        require(msg.sender != agentOwner, "ReputationRegistry: self-feedback not allowed");

        _feedbacks[agentId].push(Feedback({
            client: msg.sender,
            value: value,
            tag1: tag1,
            tag2: tag2,
            timestamp: block.timestamp
        }));

        emit NewFeedback(agentId, msg.sender, value, tag1, tag2);
    }

    /**
     * @notice Get a summary of all feedback for a given agent.
     * @return count Number of feedback entries.
     * @return totalValue Sum of all feedback values.
     */
    function getSummary(uint256 agentId) external view returns (uint64 count, int128 totalValue) {
        Feedback[] storage entries = _feedbacks[agentId];
        count = uint64(entries.length);
        for (uint256 i = 0; i < entries.length; i++) {
            totalValue += entries[i].value;
        }
    }
}
