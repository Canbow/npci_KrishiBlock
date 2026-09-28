import { Router } from 'express';
import { FabricGatewayService } from '../services/fabric-gateway.service';

export function createAssetsRouter(fabricGateway: FabricGatewayService, logsStore: any[]) {
  const router = Router();

  /**
   * POST /api/assets/mint
   * Triggers MintAsset on KrishiAssetToken chaincode
   */
  router.post('/mint', async (req, res) => {
    try {
      const { farmerId, farmerName, commodity, weightKg, grade, warehouseId, estimatedValueINR } = req.body;

      if (!farmerId || !commodity || !weightKg || !grade || !warehouseId || !estimatedValueINR) {
        return res.status(400).json({
          error: 'Missing required parameters: farmerId, commodity, weightKg, grade, warehouseId, estimatedValueINR'
        });
      }

      const assetId = `RWA-${commodity.substring(0, 3).toUpperCase()}-${Date.now().toString().slice(-6)}`;
      
      const { txHash, asset } = await fabricGateway.mintAsset({
        assetId,
        farmerId,
        farmerName: farmerName || 'Ramesh Kumar',
        commodity,
        weightKg: Number(weightKg),
        grade,
        warehouseId,
        estimatedValueINR: Number(estimatedValueINR),
        status: 'MINTED'
      });

      const logEntry = {
        id: `LOG-${Date.now()}`,
        eventType: 'ASSET_MINTED',
        assetId: asset.assetId,
        txHash,
        payloadJson: JSON.stringify(asset),
        timestamp: new Date().toISOString()
      };
      logsStore.unshift(logEntry);

      return res.status(201).json({
        message: 'Real-World Asset (RWA) successfully tokenized on NPCI Drunix Fabric Blockchain',
        txHash,
        asset
      });
    } catch (error: any) {
      console.error('Error minting asset:', error);
      return res.status(500).json({ error: error.message || 'Failed to mint asset on blockchain' });
    }
  });

  /**
   * GET /api/assets
   * Returns all tokenized assets
   */
  router.get('/', async (req, res) => {
    try {
      const assets = await fabricGateway.getAllAssets();
      return res.json(assets);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  });

  /**
   * GET /api/assets/:id
   */
  router.get('/:id', async (req, res) => {
    try {
      const asset = await fabricGateway.queryAsset(req.params.id);
      if (!asset) {
        return res.status(404).json({ error: `Asset ${req.params.id} not found` });
      }
      return res.json(asset);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  });

  return router;
}
