import { Context, Contract, Info, Returns, Transaction } from 'fabric-contract-api';

export interface KrishiAsset {
  assetId: string;
  farmerId: string;
  farmerName: string;
  commodity: string; // e.g., 'Wheat', 'Paddy', 'Cotton'
  weightKg: number;
  grade: string;     // e.g., 'Grade A', 'Grade B'
  warehouseId: string;
  estimatedValueINR: number;
  status: 'MINTED' | 'PLEDGED' | 'SETTLED' | 'DEFAULTED';
  pledgedLenderId?: string;
  loanAmountINR?: number;
  mintTimestamp: string;
  lastUpdatedTimestamp: string;
}

@Info({ title: 'KrishiAssetToken', description: 'Smart Contract for Agricultural RWA Tokenization & Collateralization' })
export class KrishiAssetTokenContract extends Contract {

  /**
   * Check if an asset exists in world state
   */
  @Transaction(false)
  @Returns('boolean')
  public async AssetExists(ctx: Context, assetId: string): Promise<boolean> {
    const assetBytes = await ctx.stub.getState(assetId);
    return assetBytes && assetBytes.length > 0;
  }

  /**
   * MintAsset - Creates a fractional RWA token representing warehouse yield receipt
   */
  @Transaction()
  public async MintAsset(
    ctx: Context,
    assetId: string,
    farmerId: string,
    farmerName: string,
    commodity: string,
    weightKgStr: string,
    grade: string,
    warehouseId: string,
    estimatedValueINRStr: string
  ): Promise<string> {
    const exists = await this.AssetExists(ctx, assetId);
    if (exists) {
      throw new Error(`Asset ${assetId} already exists`);
    }

    const weightKg = parseFloat(weightKgStr);
    const estimatedValueINR = parseFloat(estimatedValueINRStr);

    if (isNaN(weightKg) || weightKg <= 0) {
      throw new Error(`Invalid weight parameter: ${weightKgStr}`);
    }

    if (isNaN(estimatedValueINR) || estimatedValueINR <= 0) {
      throw new Error(`Invalid estimated value parameter: ${estimatedValueINRStr}`);
    }

    const txTimestamp = ctx.stub.getTxTimestamp();
    const timestampISO = new Date(txTimestamp.seconds.low * 1000).toISOString();

    const asset: KrishiAsset = {
      assetId,
      farmerId,
      farmerName,
      commodity,
      weightKg,
      grade,
      warehouseId,
      estimatedValueINR,
      status: 'MINTED',
      mintTimestamp: timestampISO,
      lastUpdatedTimestamp: timestampISO
    };

    await ctx.stub.putState(assetId, Buffer.from(JSON.stringify(asset)));
    
    // Emit event for analytics / real-time monitoring
    ctx.stub.setEvent('AssetMinted', Buffer.from(JSON.stringify(asset)));
    return JSON.stringify(asset);
  }

  /**
   * PledgeAsset - Locks RWA token in escrow for loan collateralization
   */
  @Transaction()
  public async PledgeAsset(
    ctx: Context,
    assetId: string,
    lenderId: string,
    loanAmountINRStr: string
  ): Promise<string> {
    const assetBytes = await ctx.stub.getState(assetId);
    if (!assetBytes || assetBytes.length === 0) {
      throw new Error(`Asset ${assetId} does not exist`);
    }

    const asset: KrishiAsset = JSON.parse(assetBytes.toString());

    if (asset.status !== 'MINTED') {
      throw new Error(`Asset ${assetId} cannot be pledged. Current status: ${asset.status}`);
    }

    const loanAmountINR = parseFloat(loanAmountINRStr);
    if (isNaN(loanAmountINR) || loanAmountINR <= 0) {
      throw new Error(`Invalid loan amount: ${loanAmountINRStr}`);
    }

    const txTimestamp = ctx.stub.getTxTimestamp();
    asset.status = 'PLEDGED';
    asset.pledgedLenderId = lenderId;
    asset.loanAmountINR = loanAmountINR;
    asset.lastUpdatedTimestamp = new Date(txTimestamp.seconds.low * 1000).toISOString();

    await ctx.stub.putState(assetId, Buffer.from(JSON.stringify(asset)));
    ctx.stub.setEvent('AssetPledged', Buffer.from(JSON.stringify(asset)));
    return JSON.stringify(asset);
  }

  /**
   * SettleAsset - Releases collateral upon repayment or liquidates on default
   */
  @Transaction()
  public async SettleAsset(
    ctx: Context,
    assetId: string,
    settlementAction: 'REPAID' | 'DEFAULT_LIQUIDATE',
    newOwnerId?: string
  ): Promise<string> {
    const assetBytes = await ctx.stub.getState(assetId);
    if (!assetBytes || assetBytes.length === 0) {
      throw new Error(`Asset ${assetId} does not exist`);
    }

    const asset: KrishiAsset = JSON.parse(assetBytes.toString());

    if (asset.status !== 'PLEDGED') {
      throw new Error(`Asset ${assetId} is not in PLEDGED state. Cannot settle.`);
    }

    const txTimestamp = ctx.stub.getTxTimestamp();
    asset.lastUpdatedTimestamp = new Date(txTimestamp.seconds.low * 1000).toISOString();

    if (settlementAction === 'REPAID') {
      asset.status = 'SETTLED';
      asset.pledgedLenderId = undefined;
      asset.loanAmountINR = undefined;
    } else if (settlementAction === 'DEFAULT_LIQUIDATE') {
      asset.status = 'DEFAULTED';
      if (newOwnerId) {
        asset.farmerId = newOwnerId;
      }
    } else {
      throw new Error(`Unsupported settlement action: ${settlementAction}`);
    }

    await ctx.stub.putState(assetId, Buffer.from(JSON.stringify(asset)));
    ctx.stub.setEvent('AssetSettled', Buffer.from(JSON.stringify(asset)));
    return JSON.stringify(asset);
  }

  /**
   * QueryAsset - Returns asset details by ID
   */
  @Transaction(false)
  @Returns('string')
  public async QueryAsset(ctx: Context, assetId: string): Promise<string> {
    const assetBytes = await ctx.stub.getState(assetId);
    if (!assetBytes || assetBytes.length === 0) {
      throw new Error(`Asset ${assetId} does not exist`);
    }
    return assetBytes.toString();
  }

  /**
   * GetAllAssets - Returns all RWA tokens in state
   */
  @Transaction(false)
  @Returns('string')
  public async GetAllAssets(ctx: Context): Promise<string> {
    const iterator = await ctx.stub.getStateByRange('', '');
    const allResults = [];

    let result = await iterator.next();
    while (!result.done) {
      const strValue = Buffer.from(result.value.value.toString()).toString('utf8');
      let record;
      try {
        record = JSON.parse(strValue);
      } catch (err) {
        record = strValue;
      }
      allResults.push(record);
      result = await iterator.next();
    }

    return JSON.stringify(allResults);
  }
}
