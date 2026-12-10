// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {IndexRegistry} from "../src/IndexRegistry.sol";

contract IndexRegistryTest is Test {
    IndexRegistry registry;
    address alice = address(0xA11CE);
    address bob = address(0xB0B);

    function setUp() public {
        registry = new IndexRegistry();
    }

    function _five() internal pure returns (IndexRegistry.Allocation[] memory allocations) {
        allocations = new IndexRegistry.Allocation[](5);
        for (uint256 i = 0; i < 5; i++) {
            allocations[i] = IndexRegistry.Allocation({token: address(uint160(0x1000 + i)), weightBps: 2000});
        }
    }

    function test_createRecordsCreatorRulesAndRevision() public {
        bytes32 rules = keccak256("ai-5");
        vm.prank(alice);
        uint256 id = registry.createIndex("AI 5", rules, _five());

        assertEq(id, 1);
        assertEq(registry.creatorOf(id), alice);
        assertEq(registry.rulesHashOf(id), rules);
        assertEq(registry.revisionOf(id), 1);
        assertEq(registry.nameOf(id), "AI 5");
    }

    function test_rejectWeightsThatDoNotSumTo10000() public {
        IndexRegistry.Allocation[] memory allocations = new IndexRegistry.Allocation[](1);
        allocations[0] = IndexRegistry.Allocation({token: address(0x1234), weightBps: 5000});

        vm.prank(alice);
        vm.expectRevert(IndexRegistry.BadWeights.selector);
        registry.createIndex("Broken", bytes32("rules"), allocations);
    }

    function test_onlyCreatorCanUpdate() public {
        vm.prank(alice);
        uint256 id = registry.createIndex("AI 5", bytes32("rules"), _five());

        vm.prank(bob);
        vm.expectRevert(IndexRegistry.NotCreator.selector);
        registry.updateAllocation(id, bytes32("next"), _five());
    }

    function test_creatorUpdateBumpsRevision() public {
        vm.prank(alice);
        uint256 id = registry.createIndex("AI 5", bytes32("rules"), _five());

        vm.prank(alice);
        registry.updateAllocation(id, bytes32("next"), _five());
        assertEq(registry.revisionOf(id), 2);
        assertEq(registry.rulesHashOf(id), bytes32("next"));
    }
}
