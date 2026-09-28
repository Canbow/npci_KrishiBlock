import * as grpc from '@grpc/grpc-js';
import { connect, Contract, Identity, Signer, signers } from '@hyperledger/fabric-gateway';
import * as crypto from 'crypto';
import * as fs from 'fs';
import * as path from 'path';

export interface KrishiAssetPayload {
  assetId: string;
  farmerId: string;
  farmerName: string;
  commodity: string;
  weightKg: number;
  grade: string;
  warehouseId: string;
  estimatedValueINR: number;
  status: 'MINTED' | 'PLEDGED' | 'SETTLED' | 'DEFAULTED';
  pledgedLenderId?: string;
  loanAmountINR?: number;
  mintTimestamp?: string;
  lastUpdatedTimestamp?: string;
}

export class FabricGatewayService {
  private contract: Contract | null = null;
  private inMemoryAssets: Map<string, KrishiAssetPayload> = new Map();

  constructor() {
    this.initFabricGateway();
  }

  private async initFabricGateway() {
    try {
      const peerEndpoint = process.env.FABRIC_PEER_ENDPOINT || 'localhost:7051';
      const tlsCertPath = process.env.FABRIC_TLS_CERT_PATH;
      const certPath = process.env.FABRIC_USER_CERT_PATH;
      const keyPath = process.env.FABRIC_USER_KEY_PATH;

      if (!tlsCertPath || !certPath || !keyPath || !fs.existsSync(certPath)) {
        console.warn('[Fabric Gateway] Fabric credentials not detected. Operating in high-fidelity mock gateway mode.');
        return;
      }

      const tlsRootCert = fs.readFileSync(tlsCertPath);
      const tlsCredentials = grpc.credentials.createSsl(tlsRootCert);
      const client = new grpc.Client(peerEndpoint, tlsCredentials);

      const credentials = fs.readFileSync(certPath);
      const identity: Identity = { mspId: process.env.FABRIC_MSP_ID || 'Org1MSP', credentials };

      const privateKeyPem = fs.readFileSync(keyPath);
      const privateKey = crypto.createPrivateKey(privateKeyPem);
      const signer: Signer = signers.newPrivateKeySigner(privateKey);

      const gateway = connect({
        client,
        identity,
        signer,
        evaluateOptions: () => ({ timeout: 5 }),
        endorseOptions: () => ({ timeout: 15 }),
        submitOptions: () => ({ timeout: 5 }),
        commitStatusOptions: () => ({ timeout: 60 }),
      });

      const network = gateway.getNetwork(process.env.FABRIC_CHANNEL || 'mychannel');
      this.contract = network.getContract(process.env.FABRIC_CHAINCODE || 'krishiblock', 'KrishiAssetTokenContract');
      console.log('[Fabric Gateway] Successfully connected to Hyperledger Fabric network!');
    } catch (error) {
      console.warn('[Fabric Gateway] Could not connect to live Fabric peer. Using high-fidelity mock gateway fallback.', error);
    }
  }

  public async mintAsset(payload: KrishiAssetPayload): Promise<{ txHash: string; asset: KrishiAssetPayload }> {
    const txHash = `0x${crypto.randomBytes(32).toString('hex')}`;
    const timestampISO = new Date().toISOString();

    const assetData: KrishiAssetPayload = {
      ...payload,
      status: 'MINTED',
      mintTimestamp: timestampISO,
      lastUpdatedTimestamp: timestampISO
    };

    if (this.contract) {
      try {
        const result = await this.contract.submitTransaction(
          'MintAsset',
          assetData.assetId,
          assetData.farmerId,
          assetData.farmerName,
          assetData.commodity,
          assetData.weightKg.toString(),
          assetData.grade,
          assetData.warehouseId,
          assetData.estimatedValueINR.toString()
        );
        return { txHash, asset: JSON.parse(result.toString()) };
      } catch (err) {
        console.error('[Fabric Gateway Error] MintAsset failed on chaincode:', err);
        throw err;
      }
    }

    // In-memory fallback
    this.inMemoryAssets.set(assetData.assetId, assetData);
    return { txHash, asset: assetData };
  }

  public async pledgeAsset(assetId: string, lenderId: string, loanAmountINR: number): Promise<{ txHash: string; asset: KrishiAssetPayload }> {
    const txHash = `0x${crypto.randomBytes(32).toString('hex')}`;
    const timestampISO = new Date().toISOString();

    if (this.contract) {
      try {
        const result = await this.contract.submitTransaction(
          'PledgeAsset',
          assetId,
          lenderId,
          loanAmountINR.toString()
        );
        return { txHash, asset: JSON.parse(result.toString()) };
      } catch (err) {
        console.error('[Fabric Gateway Error] PledgeAsset failed on chaincode:', err);
        throw err;
      }
    }

    const asset = this.inMemoryAssets.get(assetId);
    if (!asset) {
      throw new Error(`Asset ${assetId} not found on chaincode.`);
    }

    asset.status = 'PLEDGED';
    asset.pledgedLenderId = lenderId;
    asset.loanAmountINR = loanAmountINR;
    asset.lastUpdatedTimestamp = timestampISO;

    this.inMemoryAssets.set(assetId, asset);
    return { txHash, asset };
  }

  public async settleAsset(assetId: string, action: 'REPAID' | 'DEFAULT_LIQUIDATE', newOwnerId?: string): Promise<{ txHash: string; asset: KrishiAssetPayload }> {
    const txHash = `0x${crypto.randomBytes(32).toString('hex')}`;
    const timestampISO = new Date().toISOString();

    if (this.contract) {
      try {
        const result = await this.contract.submitTransaction(
          'SettleAsset',
          assetId,
          action,
          newOwnerId || ''
        );
        return { txHash, asset: JSON.parse(result.toString()) };
      } catch (err) {
        console.error('[Fabric Gateway Error] SettleAsset failed on chaincode:', err);
        throw err;
      }
    }

    const asset = this.inMemoryAssets.get(assetId);
    if (!asset) {
      throw new Error(`Asset ${assetId} not found on chaincode.`);
    }

    asset.status = action === 'REPAID' ? 'SETTLED' : 'DEFAULTED';
    asset.lastUpdatedTimestamp = timestampISO;

    this.inMemoryAssets.set(assetId, asset);
    return { txHash, asset };
  }

  public async queryAsset(assetId: string): Promise<KrishiAssetPayload | null> {
    if (this.contract) {
      const result = await this.contract.evaluateTransaction('QueryAsset', assetId);
      return JSON.parse(result.toString());
    }

    return this.inMemoryAssets.get(assetId) || null;
  }

  public async getAllAssets(): Promise<KrishiAssetPayload[]> {
    if (this.contract) {
      const result = await this.contract.evaluateTransaction('GetAllAssets');
      return JSON.parse(result.toString());
    }

    return Array.from(this.inMemoryAssets.values());
  }
}
