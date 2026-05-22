// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {CassandraRegistry} from "../src/CassandraRegistry.sol";

contract Deploy is Script {
    function run() external returns (CassandraRegistry registry) {
        uint256 pk = vm.envUint("DEPLOYER_PK");
        address agent = vm.envAddress("AGENT_WALLET");
        console.log("Deploying CassandraRegistry");
        console.log("  Deployer:", vm.addr(pk));
        console.log("  Agent:", agent);
        vm.startBroadcast(pk);
        registry = new CassandraRegistry(agent);
        vm.stopBroadcast();
        console.log("Deployed at:", address(registry));
    }
}
