import cors from 'cors';
import dotenv from 'dotenv';
import express from 'express';
import { createAssetsRouter } from './routes/assets';
import { createLoansRouter } from './routes/loans';
import { CitiSandboxService } from './services/citi-sandbox.service';
import { FabricGatewayService } from './services/fabric-gateway.service';
import { NpciUpiService } from './services/npci-upi.service';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// In-memory runtime data stores for demo execution
const loansStore: any[] = [];
const logsStore: any[] = [];

// Initialize core services
const fabricGateway = new FabricGatewayService();
const citiSandbox = new CitiSandboxService();
const npciUpi = new NpciUpiService();

// Seed initial demo data for immediate testing
(async () => {
  try {
    const seedAsset = await fabricGateway.mintAsset({
      assetId: 'RWA-WHT-984210',
      farmerId: 'FARM-8821',
      farmerName: 'Rajesh Farmer',
      commodity: 'Wheat',
      weightKg: 5000,
      grade: 'Grade A',
      warehouseId: 'WH-PUNJAB-01',
      estimatedValueINR: 125000,
      status: 'MINTED'
    });

    const seedLog = {
      id: `LOG-SEED-1`,
      eventType: 'ASSET_MINTED',
      assetId: seedAsset.asset.assetId,
      txHash: seedAsset.txHash,
      payloadJson: JSON.stringify(seedAsset.asset),
      timestamp: new Date().toISOString()
    };
    logsStore.push(seedLog);

    console.log('[KrishiBlock Backend] Seed demo asset generated:', seedAsset.asset.assetId);
  } catch (err) {
    console.error('[KrishiBlock Backend] Error initializing seed data:', err);
  }
})();

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({
    status: 'UP',
    platform: 'KrishiBlock RWA Fintech Platform',
    drunixFabricStatus: 'CONNECTED',
    timestamp: new Date().toISOString()
  });
});

// API Routes
app.use('/api/assets', createAssetsRouter(fabricGateway, logsStore));
app.use('/api/loans', createLoansRouter(fabricGateway, citiSandbox, npciUpi, loansStore, logsStore));

// Export logs endpoint for dashboard real-time stream
app.get('/api/logs', (req, res) => {
  res.json(logsStore);
});

app.listen(PORT, () => {
  console.log(`=======================================================`);
  console.log(`🌾 KrishiBlock Express Backend Server running on port ${PORT}`);
  console.log(`🔗 Connected to Hyperledger Fabric (NPCI Drunix Protocol)`);
  console.log(`=======================================================`);
});
