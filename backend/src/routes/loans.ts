import { Router } from 'express';
import { CitiSandboxService } from '../services/citi-sandbox.service';
import { FabricGatewayService } from '../services/fabric-gateway.service';
import { NpciUpiService } from '../services/npci-upi.service';

export function createLoansRouter(
  fabricGateway: FabricGatewayService,
  citiSandbox: CitiSandboxService,
  npciUpi: NpciUpiService,
  loansStore: any[],
  logsStore: any[]
) {
  const router = Router();

  /**
   * POST /api/loans/request
   * Farmer requests loan collateralized by RWA token.
   * Invokes Citi Sandbox for instant underwriting and locks collateral via PledgeAsset.
   */
  router.post('/request', async (req, res) => {
    try {
      const { farmerId, assetId, requestedAmountINR, farmerVpa } = req.body;

      if (!farmerId || !assetId || !requestedAmountINR) {
        return res.status(400).json({
          error: 'Missing required parameters: farmerId, assetId, requestedAmountINR'
        });
      }

      const asset = await fabricGateway.queryAsset(assetId);
      if (!asset) {
        return res.status(404).json({ error: `Asset ${assetId} not found on chaincode` });
      }

      if (asset.status !== 'MINTED') {
        return res.status(400).json({
          error: `Asset ${assetId} is currently ${asset.status}. Only MINTED assets can be pledged for loan.`
        });
      }

      // Step 1: Perform Citi Sandbox automated underwriting assessment
      const underwritingResult = await citiSandbox.evaluateLoanUnderwriting({
        farmerId,
        assetId,
        commodity: asset.commodity,
        estimatedAssetValueINR: asset.estimatedValueINR,
        requestedLoanAmountINR: Number(requestedAmountINR),
        grade: asset.grade
      });

      if (!underwritingResult.approved) {
        return res.status(400).json({
          message: 'Loan Underwriting Rejected by Citi Sandbox',
          underwritingResult
        });
      }

      // Step 2: Pledge RWA Token on Hyperledger Fabric Blockchain Escrow
      const lenderId = 'CITI-NA-INDIA-ORG';
      const pledgeTx = await fabricGateway.pledgeAsset(
        assetId,
        lenderId,
        underwritingResult.approvedLoanAmountINR
      );

      const loanRecord = {
        loanId: `LOAN-${Date.now().toString().slice(-6)}`,
        farmerId,
        farmerVpa: farmerVpa || `${farmerId.toLowerCase()}@upi`,
        assetId,
        commodity: asset.commodity,
        requestedAmountINR: Number(requestedAmountINR),
        approvedAmountINR: underwritingResult.approvedLoanAmountINR,
        interestRate: underwritingResult.interestRate,
        tenureMonths: 6,
        status: 'UNDERWRITING_APPROVED',
        citiReferenceId: underwritingResult.citiReferenceId,
        pledgeTxHash: pledgeTx.txHash,
        riskScore: underwritingResult.riskScore,
        createdAt: new Date().toISOString()
      };

      loansStore.unshift(loanRecord);

      const logEntry = {
        id: `LOG-${Date.now()}`,
        eventType: 'LOAN_APPROVED_AND_PLEDGED',
        assetId,
        loanId: loanRecord.loanId,
        txHash: pledgeTx.txHash,
        payloadJson: JSON.stringify({ loanRecord, underwritingResult }),
        timestamp: new Date().toISOString()
      };
      logsStore.unshift(logEntry);

      return res.status(200).json({
        message: 'Loan successfully underwritten and collateral pledged on blockchain',
        loanRecord,
        underwritingResult,
        pledgeTxHash: pledgeTx.txHash
      });
    } catch (error: any) {
      console.error('Error requesting loan:', error);
      return res.status(500).json({ error: error.message || 'Failed to process loan request' });
    }
  });

  /**
   * POST /api/loans/disburse
   * Disburses underwritten loan amount via NPCI Drunix UPI T+0 settlement
   */
  router.post('/disburse', async (req, res) => {
    try {
      const { loanId } = req.body;

      if (!loanId) {
        return res.status(400).json({ error: 'Missing loanId parameter' });
      }

      const loanIndex = loansStore.findIndex((l) => l.loanId === loanId);
      if (loanIndex === -1) {
        return res.status(404).json({ error: `Loan ID ${loanId} not found` });
      }

      const loan = loansStore[loanIndex];
      if (loan.status === 'DISBURSED') {
        return res.status(400).json({ error: `Loan ${loanId} has already been disbursed.` });
      }

      // Step 1: Execute instant T+0 fiat transfer via NPCI Drunix UPI Gateway
      const upiResult = await npciUpi.disburseInstantCredit({
        farmerVpa: loan.farmerVpa,
        amountINR: loan.approvedAmountINR,
        loanId: loan.loanId,
        citiReferenceId: loan.citiReferenceId
      });

      // Update loan status
      loan.status = 'DISBURSED';
      loan.npciUpiTxId = upiResult.npciUpiTxId;
      loan.disbursedAt = upiResult.timestamp;
      loansStore[loanIndex] = loan;

      const logEntry = {
        id: `LOG-${Date.now()}`,
        eventType: 'FIAT_CREDIT_DISBURSED',
        assetId: loan.assetId,
        loanId: loan.loanId,
        txHash: upiResult.npciUpiTxId,
        payloadJson: JSON.stringify({ loan, upiResult }),
        timestamp: new Date().toISOString()
      };
      logsStore.unshift(logEntry);

      return res.status(200).json({
        message: 'Credit disbursed instantly via NPCI Drunix UPI T+0 fast payment rail',
        loan,
        upiResult
      });
    } catch (error: any) {
      console.error('Error disbursing loan:', error);
      return res.status(500).json({ error: error.message || 'Failed to disburse loan' });
    }
  });

  /**
   * GET /api/loans
   */
  router.get('/', (req, res) => {
    return res.json(loansStore);
  });

  /**
   * GET /api/logs
   */
  router.get('/logs/stream', (req, res) => {
    return res.json(logsStore);
  });

  return router;
}
