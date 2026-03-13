// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC721/ERC721.sol";
import "@openzeppelin/contracts/token/ERC721/extensions/ERC721URIStorage.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title IdentityRegistry
 * @notice Simplified ERC-8004 Identity Registry (PoC version).
 *         Registers AI agents as ERC-721 NFTs with an agentURI pointing
 *         to their A2A/MCP endpoint metadata.
 */
contract IdentityRegistry is ERC721, ERC721URIStorage, Ownable {
    uint256 private _nextAgentId;

    event Registered(uint256 indexed agentId, address indexed owner, string agentURI);
    event URIUpdated(uint256 indexed agentId, string newURI);

    constructor() ERC721("ERC8004Agent", "AGENT") Ownable(msg.sender) {
        _nextAgentId = 1;
    }

    /**
     * @notice Register a new agent. Mints an NFT to the caller.
     * @param agentURI URI pointing to the agent's registration file (JSON).
     * @return agentId The newly minted agent token ID.
     */
    function register(string calldata agentURI) external returns (uint256 agentId) {
        agentId = _nextAgentId++;
        _safeMint(msg.sender, agentId);
        _setTokenURI(agentId, agentURI);
        emit Registered(agentId, msg.sender, agentURI);
    }

    /**
     * @notice Update the URI of an existing agent. Only the token owner may call.
     */
    function setAgentURI(uint256 agentId, string calldata newURI) external {
        require(ownerOf(agentId) == msg.sender, "IdentityRegistry: caller is not agent owner");
        _setTokenURI(agentId, newURI);
        emit URIUpdated(agentId, newURI);
    }

    /**
     * @notice Get the URI for the given agent.
     */
    function getAgentURI(uint256 agentId) external view returns (string memory) {
        return tokenURI(agentId);
    }

    // ---- Required overrides for ERC721 + ERC721URIStorage ----

    function tokenURI(uint256 tokenId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (string memory)
    {
        return super.tokenURI(tokenId);
    }

    function supportsInterface(bytes4 interfaceId)
        public
        view
        override(ERC721, ERC721URIStorage)
        returns (bool)
    {
        return super.supportsInterface(interfaceId);
    }
}
