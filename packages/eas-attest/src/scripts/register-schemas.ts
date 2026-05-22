import { SchemaRegistry } from '@ethereum-attestation-service/eas-sdk';
import { ethers } from 'ethers';
import { EAS_SCHEMA_REGISTRY_BASE, SIGNAL_SCHEMA, RESOLUTION_SCHEMA } from '@cassandra/core';

async function main() {
  const rpc = process.env.BASE_MAINNET_RPC;
  const pk = process.env.AGENT_PK || process.env.DEPLOYER_PK;
  if (!rpc || !pk) throw new Error('BASE_MAINNET_RPC and (AGENT_PK or DEPLOYER_PK) required');

  const provider = new ethers.JsonRpcProvider(rpc);
  const signer = new ethers.Wallet(pk, provider);
  const registry = new SchemaRegistry(EAS_SCHEMA_REGISTRY_BASE);
  registry.connect(signer);

  console.log('Registering SIGNAL_SCHEMA:', SIGNAL_SCHEMA);
  const signalTx = await registry.register({
    schema: SIGNAL_SCHEMA,
    resolverAddress: '0x0000000000000000000000000000000000000000',
    revocable: true,
  });
  const signalUID = await signalTx.wait();
  console.log('SIGNAL schema UID:', signalUID);

  console.log('Registering RESOLUTION_SCHEMA:', RESOLUTION_SCHEMA);
  const resolutionTx = await registry.register({
    schema: RESOLUTION_SCHEMA,
    resolverAddress: '0x0000000000000000000000000000000000000000',
    revocable: true,
  });
  const resolutionUID = await resolutionTx.wait();
  console.log('RESOLUTION schema UID:', resolutionUID);

  console.log('\nAdd these to your .env:');
  console.log('EAS_SCHEMA_UID_SIGNAL=' + signalUID);
  console.log('EAS_SCHEMA_UID_RESOLUTION=' + resolutionUID);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
