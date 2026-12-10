// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {IndexRegistry} from "../src/IndexRegistry.sol";

/// @notice Broadcasts IndexRegistry. The contract stores a rules hash and target weights. It cannot hold tokens.
contract DeployIndexRegistry is Script {
    function run() external returns (IndexRegistry registry) {
        vm.startBroadcast();
        registry = new IndexRegistry();
        vm.stopBroadcast();
        console2.log("IndexRegistry", address(registry));
    }
}
