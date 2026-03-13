// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "./IdentityRegistry.sol";

/**
 * @title ValidationRegistry
 * @notice Simplified ERC-8004 Validation Registry (PoC version).
 *         Allows agent owners to request third-party validation and
 *         validators to respond with a score.
 */
contract ValidationRegistry {
    enum Status { None, Requested, Responded }

    struct ValidationRecord {
        address requester;
        address validator;
        uint256 agentId;
        string requestURI;
        uint8 response;
        string tag;
        Status status;
        uint256 lastUpdate;
    }

    IdentityRegistry public immutable identityRegistry;

    // requestHash => validation record
    mapping(bytes32 => ValidationRecord) private _records;

    event ValidationRequested(
        bytes32 indexed requestHash,
        address indexed validator,
        uint256 indexed agentId,
        string requestURI
    );

    event ValidationResponded(
        bytes32 indexed requestHash,
        uint8 response,
        string tag
    );

    constructor(address _identityRegistry) {
        identityRegistry = IdentityRegistry(_identityRegistry);
    }

    /**
     * @notice Request validation from a designated validator.
     * @dev Only the owner of the agent NFT may request validation.
     */
    function validationRequest(
        address validator,
        uint256 agentId,
        string calldata requestURI,
        bytes32 requestHash
    ) external {
        address agentOwner = identityRegistry.ownerOf(agentId);
        require(msg.sender == agentOwner, "ValidationRegistry: caller is not agent owner");
        require(_records[requestHash].status == Status.None, "ValidationRegistry: request already exists");

        _records[requestHash] = ValidationRecord({
            requester: msg.sender,
            validator: validator,
            agentId: agentId,
            requestURI: requestURI,
            response: 0,
            tag: "",
            status: Status.Requested,
            lastUpdate: block.timestamp
        });

        emit ValidationRequested(requestHash, validator, agentId, requestURI);
    }

    /**
     * @notice Respond to a validation request.
     * @dev Only the designated validator for this request may respond.
     */
    function validationResponse(
        bytes32 requestHash,
        uint8 response,
        string calldata tag
    ) external {
        ValidationRecord storage record = _records[requestHash];
        require(record.status == Status.Requested || record.status == Status.Responded,
            "ValidationRegistry: no pending request");
        require(msg.sender == record.validator, "ValidationRegistry: caller is not designated validator");

        record.response = response;
        record.tag = tag;
        record.status = Status.Responded;
        record.lastUpdate = block.timestamp;

        emit ValidationResponded(requestHash, response, tag);
    }

    /**
     * @notice Get the current validation status for a request hash.
     */
    function getValidationStatus(bytes32 requestHash)
        external
        view
        returns (
            address validator,
            uint256 agentId,
            uint8 response,
            string memory tag,
            Status status,
            uint256 lastUpdate
        )
    {
        ValidationRecord storage record = _records[requestHash];
        return (
            record.validator,
            record.agentId,
            record.response,
            record.tag,
            record.status,
            record.lastUpdate
        );
    }
}
