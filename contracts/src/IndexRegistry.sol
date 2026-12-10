// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title IndexRegistry
/// @notice Non-custodial record of programmable stock-index methodologies.
///         Stores a rules hash and target allocations. It never holds tokens,
///         mints shares, or moves balances.
contract IndexRegistry {
    struct Allocation {
        address token;
        uint16 weightBps;
    }

    uint256 public nextId;

    mapping(uint256 => address) public creatorOf;
    mapping(uint256 => string) public nameOf;
    mapping(uint256 => bytes32) public rulesHashOf;
    mapping(uint256 => uint64) public revisionOf;
    mapping(uint256 => uint64) public updatedAtOf;

    event IndexCreated(uint256 indexed indexId, address indexed creator, string name, bytes32 rulesHash);

    event AllocationRecorded(
        uint256 indexed indexId,
        uint64 indexed revision,
        bytes32 rulesHash,
        Allocation[] allocations
    );

    error EmptyName();
    error BadWeights();
    error UnknownIndex();
    error NotCreator();
    error NoAllocations();

    function createIndex(string calldata name, bytes32 rulesHash, Allocation[] calldata allocations)
        external
        returns (uint256 indexId)
    {
        if (bytes(name).length == 0) revert EmptyName();
        _checkAllocations(allocations);

        indexId = ++nextId;
        creatorOf[indexId] = msg.sender;
        nameOf[indexId] = name;
        rulesHashOf[indexId] = rulesHash;
        revisionOf[indexId] = 1;
        updatedAtOf[indexId] = uint64(block.timestamp);

        emit IndexCreated(indexId, msg.sender, name, rulesHash);
        emit AllocationRecorded(indexId, 1, rulesHash, allocations);
    }

    function updateAllocation(uint256 indexId, bytes32 rulesHash, Allocation[] calldata allocations) external {
        if (creatorOf[indexId] == address(0)) revert UnknownIndex();
        if (creatorOf[indexId] != msg.sender) revert NotCreator();
        _checkAllocations(allocations);

        uint64 revision = revisionOf[indexId] + 1;
        revisionOf[indexId] = revision;
        rulesHashOf[indexId] = rulesHash;
        updatedAtOf[indexId] = uint64(block.timestamp);

        emit AllocationRecorded(indexId, revision, rulesHash, allocations);
    }

    function _checkAllocations(Allocation[] calldata allocations) internal pure {
        if (allocations.length == 0) revert NoAllocations();

        uint256 sum;
        for (uint256 i = 0; i < allocations.length; i++) {
            if (allocations[i].token == address(0) || allocations[i].weightBps == 0) revert BadWeights();
            sum += allocations[i].weightBps;
        }
        if (sum != 10_000) revert BadWeights();
    }
}
