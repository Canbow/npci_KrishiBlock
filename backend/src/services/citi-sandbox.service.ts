export interface CitiUnderwritingRequest {
  farmerId: string;
  assetId: string;
  commodity: string;
  estimatedAssetValueINR: number;
  requestedLoanAmountINR: number;
  grade: string;
}

export interface CitiUnderwritingResponse {
  approved: boolean;
  citiReferenceId: string;
  approvedLoanAmountINR: number;
  ltvRatio: number;
  interestRate: number;
  riskScore: number;
  reason: string;
}

/**
 * Citi Sandbox Integration Service
 * Performs automated credit scoring, LTV calculation, and loan risk underwriting
 * for tokenized agricultural Real-World Assets (RWAs).
 */
export class CitiSandboxService {
  private static readonly MAX_LTV_RATIO = 0.75; // 75% max Loan-To-Value for Grade A assets
  private static readonly BASE_INTEREST_RATE = 8.5; // 8.5% p.a.

  public async evaluateLoanUnderwriting(
    request: CitiUnderwritingRequest
  ): Promise<CitiUnderwritingResponse> {
    console.log(`[Citi Sandbox] Evaluating loan request for Asset ${request.assetId}, Farmer ${request.farmerId}`);

    // Mock API processing delay
    await new Promise((resolve) => setTimeout(resolve, 300));

    const maxAllowedLoan = request.estimatedAssetValueINR * CitiSandboxService.MAX_LTV_RATIO;
    const ltvRatio = Number((request.requestedLoanAmountINR / request.estimatedAssetValueINR).toFixed(2));

    // Underwriting decision logic
    let approved = true;
    let reason = 'Approved under Citi Krishi-RWA Instant Disburse Protocol.';
    let riskScore = 850;

    if (ltvRatio > CitiSandboxService.MAX_LTV_RATIO) {
      approved = false;
      reason = `Loan-to-Value ratio (${(ltvRatio * 100).toFixed(1)}%) exceeds maximum threshold of ${CitiSandboxService.MAX_LTV_RATIO * 100}%.`;
      riskScore = 580;
    } else if (request.grade === 'Grade C') {
      riskScore = 640;
      if (ltvRatio > 0.50) {
        approved = false;
        reason = 'Grade C quality assets restricted to maximum 50% LTV.';
      }
    }

    const citiReferenceId = `CITI-RWA-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    const approvedLoanAmountINR = approved ? Math.min(request.requestedLoanAmountINR, maxAllowedLoan) : 0;

    return {
      approved,
      citiReferenceId,
      approvedLoanAmountINR,
      ltvRatio,
      interestRate: CitiSandboxService.BASE_INTEREST_RATE,
      riskScore,
      reason
    };
  }
}
