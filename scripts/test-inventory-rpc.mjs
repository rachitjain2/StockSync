import { GraftConfig, InventoryService } from '@graft/npm-stocksync-inventory-service';

GraftConfig.host = 'ws://localhost:8081/ws';
GraftConfig.stateless = true;

async function run() {
  console.log('Connecting to Graftcode Gateway on ws://localhost:8081/ws...');
  const pingResult = await InventoryService.ping('TestClient');
  console.log('pingResult direct:', pingResult);

  const products = await InventoryService.getProducts({});
  console.log('Retrieved products count:', products.length);
  const p = products[0];
  const nameVal = await p.get_name();
  console.log('name raw:', nameVal);
  console.log('name value:', await nameVal.getValue());

  process.exit(0);
}

run().catch((err) => {
  console.error('Error invoking InventoryService via Graftcode:', err);
  process.exit(1);
});
