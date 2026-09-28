import {
  Activity,
  AlertCircle,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  CreditCard,
  Database,
  FileCheck,
  Landmark,
  Layers,
  RefreshCw,
  ShieldCheck,
  Zap
} from 'lucide-react';
import React, { useEffect, useState } from 'react';
import {
  Bar,
  BarChart,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';

interface Asset {
  assetId: string;
  farmerId: string;
  farmerName: string;
  commodity: string;
  weightKg: number;
  grade: string;
  warehouseId: string;
  estimatedValueINR: number;
  status: string;
}

interface Loan {
  loanId: string;
  farmerId: string;
  farmerVpa: string;
  assetId: string;
  commodity: string;
  requestedAmountINR: number;
  approvedAmountINR: number;
  interestRate: number;
  status: string;
  citiReferenceId: string;
  pledgeTxHash: string;
  npciUpiTxId?: string;
  createdAt: string;
}

interface TxLog {
  id: string;
  eventType: string;
  assetId: string;
  loanId?: string;
  txHash: string;
  timestamp: string;
}

const COLORS = ['#002D62', '#15803D', '#D97706', '#ED1C24', '#6366F1'];

export default function App() {
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loans, setLoans] = useState<Loan[]>([]);
  const [logs, setLogs] = useState<TxLog[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastUpdated, setLastUpdated] = useState<string>('');
  const [actionProcessing, setActionProcessing] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const fetchData = async (isManual = false) => {
    try {
      setLoading(true);
      const [resAssets, resLoans, resLogs] = await Promise.all([
        fetch('/api/assets').then((r) => r.json()),
        fetch('/api/loans').then((r) => r.json()),
        fetch('/api/logs').then((r) => r.json())
      ]);

      setAssets(Array.isArray(resAssets) ? resAssets : []);
      setLoans(Array.isArray(resLoans) ? resLoans : []);
      setLogs(Array.isArray(resLogs) ? resLogs : []);
      setLastUpdated(new Date().toLocaleTimeString());

      if (isManual) {
        setToastMessage(`🔄 Dashboard data refreshed successfully at ${new Date().toLocaleTimeString()}`);
        setTimeout(() => setToastMessage(null), 3000);
      }
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    const interval = setInterval(() => fetchData(false), 8000);
    return () => clearInterval(interval);
  }, []);

  const handleDisburse = async (loanId: string) => {
    try {
      setActionProcessing(loanId);
      const res = await fetch('/api/loans/disburse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ loanId })
      });
      const data = await res.json();
      if (res.ok) {
        setToastMessage(`⚡ Disbursed ₹${data.loan.approvedAmountINR.toLocaleString('en-IN')} via NPCI UPI! Tx: ${data.upiResult.npciUpiTxId}`);
        fetchData();
      } else {
        alert(data.error || 'Disbursement failed');
      }
    } catch (err) {
      console.error('Disbursement error:', err);
    } finally {
      setActionProcessing(null);
      setTimeout(() => setToastMessage(null), 5000);
    }
  };

  // Metrics Calculations
  const totalTokenizedValue = assets.reduce((acc, a) => acc + a.estimatedValueINR, 0);
  const totalLockedCollateral = assets.reduce((acc, a) => acc + (a.status === 'PLEDGED' ? a.estimatedValueINR : 0), 0);
  const totalDisbursedCapital = loans.reduce((acc, l) => acc + (l.status === 'DISBURSED' ? l.approvedAmountINR : 0), 0);
  const activeLoansCount = loans.filter((l) => l.status === 'UNDERWRITING_APPROVED' || l.status === 'DISBURSED').length;

  // Dynamic Chart Data Calculations
  // 1. Collateral Breakdown by Commodity (from actual assets)
  const commodityDataMap: { [key: string]: number } = {};
  assets.forEach((a) => {
    commodityDataMap[a.commodity] = (commodityDataMap[a.commodity] || 0) + a.estimatedValueINR;
  });
  const commodityChartData = Object.keys(commodityDataMap).map((key) => ({
    name: key,
    value: commodityDataMap[key]
  }));

  // 2. Loan Capital Underwriting by Commodity (from actual active loans)
  const loanCommodityMap: { [key: string]: number } = {};
  loans.forEach((l) => {
    loanCommodityMap[l.commodity] = (loanCommodityMap[l.commodity] || 0) + l.approvedAmountINR;
  });
  const loanChartData = Object.keys(loanCommodityMap).map((key) => ({
    name: key,
    amount: loanCommodityMap[key]
  }));

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col">
      {/* Top Navigation Header */}
      <header className="border-b border-slate-800 bg-slate-950/80 backdrop-blur sticky top-0 z-50 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-gradient-to-tr from-emerald-600 to-teal-500 rounded-lg shadow-lg">
            <Landmark className="w-6 h-6 text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight text-white">KrishiBlock</h1>
              <span className="text-xs px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30 font-semibold">
                Citi Bank Sandbox
              </span>
            </div>
            <p className="text-xs text-slate-400">RWA Tokenization & Instant Credit on NPCI Drunix Fabric Network</p>
          </div>
        </div>

        <div className="flex items-center gap-4">
          {lastUpdated && (
            <span className="text-xs text-slate-400 hidden sm:inline-block font-mono">
              Last synced: {lastUpdated}
            </span>
          )}
          <div className="flex items-center gap-2 text-xs bg-slate-800 px-3 py-1.5 rounded-full border border-slate-700">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            <span className="text-slate-300 font-mono">Channel: drunix-channel</span>
          </div>
          <button
            onClick={() => fetchData(true)}
            className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-300 transition flex items-center gap-1.5 text-xs"
            title="Refresh Data"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 p-6 max-w-7xl mx-auto w-full space-y-6">
        {toastMessage && (
          <div className="bg-emerald-950/90 border border-emerald-500/40 text-emerald-200 px-4 py-3 rounded-lg flex items-center gap-3 shadow-lg animate-fade-in">
            <Zap className="w-5 h-5 text-emerald-400 shrink-0" />
            <span className="text-sm font-medium">{toastMessage}</span>
          </div>
        )}

        {/* High-Level Metric Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-5">
          <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Locked Collateral (RWA Pledged)</span>
              <Coins className="w-5 h-5 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white">₹{totalLockedCollateral.toLocaleString('en-IN')}</div>
            <div className="text-xs text-emerald-400 flex items-center gap-1 mt-2">
              <ShieldCheck className="w-3.5 h-3.5" /> Total Minted: ₹{totalTokenizedValue.toLocaleString('en-IN')}
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Disbursed Capital (UPI T+0)</span>
              <CreditCard className="w-5 h-5 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white">₹{totalDisbursedCapital.toLocaleString('en-IN')}</div>
            <div className="text-xs text-blue-400 flex items-center gap-1 mt-2">
              <Zap className="w-3.5 h-3.5" /> Instant NPCI Settlement
            </div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Active Agricultural Loans</span>
              <FileCheck className="w-5 h-5 text-blue-400" />
            </div>
            <div className="text-2xl font-bold text-white">{activeLoansCount}</div>
            <div className="text-xs text-slate-400 mt-2">Avg Interest: 8.5% p.a.</div>
          </div>

          <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between text-slate-400 mb-2">
              <span className="text-xs font-semibold uppercase tracking-wider">Underwriting Risk Score</span>
              <Activity className="w-5 h-5 text-indigo-400" />
            </div>
            <div className="text-2xl font-bold text-emerald-400">
              {loans.length > 0 ? '845 / 900' : 'N/A'}
            </div>
            <div className="text-xs text-slate-400 mt-2">Citi Automated Underwriting</div>
          </div>
        </div>

        {/* Analytics Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 flex flex-col">
            <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-emerald-400" /> Collateral Breakdown by Commodity
              </span>
              <span className="text-xs text-slate-400">Total Assets: {assets.length}</span>
            </h3>
            <div className="h-64 w-full flex items-center justify-center">
              {commodityChartData.length === 0 ? (
                <div className="text-center text-slate-500 text-xs">
                  No crop assets tokenized yet. Mint receipts in mobile app to view chart.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={commodityChartData}
                      cx="50%"
                      cy="50%"
                      innerRadius={55}
                      outerRadius={85}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {commodityChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                      formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, 'Tokenized Value']}
                    />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          <div className="bg-slate-800/60 border border-slate-700/50 rounded-xl p-5 flex flex-col">
            <h3 className="text-sm font-semibold text-slate-200 mb-4 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <BarChart className="w-4 h-4 text-blue-400" /> Loan Capital Underwriting by Commodity
              </span>
              <span className="text-xs text-slate-400">Active Loans: {loans.length}</span>
            </h3>
            <div className="h-64 w-full flex items-center justify-center">
              {loanChartData.length === 0 ? (
                <div className="text-center text-slate-500 text-xs">
                  No active loans taken yet. Request a loan in Farmer Portal to populate chart.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={loanChartData}>
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" tickFormatter={(v) => `₹${v / 1000}k`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#f8fafc' }}
                      formatter={(val: number) => [`₹${val.toLocaleString('en-IN')}`, 'Underwritten Loan Capital']}
                    />
                    <Bar dataKey="amount" fill="#002D62" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        </div>

        {/* Active Loans & Underwriting Table */}
        <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl overflow-hidden shadow-sm">
          <div className="px-6 py-4 border-b border-slate-700/60 flex items-center justify-between">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-emerald-400" /> Active Agricultural Loans & NPCI T+0 Settlement
            </h3>
            <span className="text-xs text-slate-400">Total Loans: {loans.length}</span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-900/60 text-xs uppercase tracking-wider text-slate-400">
                <tr>
                  <th className="px-6 py-3">Loan ID</th>
                  <th className="px-6 py-3">Farmer VPA</th>
                  <th className="px-6 py-3">RWA Asset ID</th>
                  <th className="px-6 py-3">Commodity</th>
                  <th className="px-6 py-3">Approved Credit</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-700/40">
                {loans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8 text-center text-slate-500">
                      No active loan requests. Mint assets in mobile app and click "Request Instant Loan" to trigger underwriting.
                    </td>
                  </tr>
                ) : (
                  loans.map((loan) => (
                    <tr key={loan.loanId} className="hover:bg-slate-700/30 transition">
                      <td className="px-6 py-4 font-mono font-medium text-white">{loan.loanId}</td>
                      <td className="px-6 py-4 text-xs font-mono text-emerald-300">{loan.farmerVpa}</td>
                      <td className="px-6 py-4 text-xs font-mono text-blue-300">{loan.assetId}</td>
                      <td className="px-6 py-4">{loan.commodity}</td>
                      <td className="px-6 py-4 font-semibold text-white">₹{loan.approvedAmountINR.toLocaleString('en-IN')}</td>
                      <td className="px-6 py-4">
                        {loan.status === 'DISBURSED' ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Disbursed (T+0)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
                            <AlertCircle className="w-3.5 h-3.5" /> Ready for Disburse
                          </span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-right">
                        {loan.status !== 'DISBURSED' ? (
                          <button
                            onClick={() => handleDisburse(loan.loanId)}
                            disabled={actionProcessing === loan.loanId}
                            className="bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-1.5 rounded-lg text-xs font-medium transition flex items-center gap-1.5 ml-auto shadow-sm"
                          >
                            <Zap className="w-3.5 h-3.5" />
                            {actionProcessing === loan.loanId ? 'Settling...' : 'Disburse UPI'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500 font-mono" title={`NPCI Tx: ${loan.npciUpiTxId}`}>
                            {loan.npciUpiTxId?.slice(0, 16)}...
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Real-time Blockchain Transaction Event Audit Stream */}
        <div className="bg-slate-800/80 border border-slate-700/60 rounded-xl p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Database className="w-5 h-5 text-blue-400" /> NPCI Drunix Fabric Audit Stream
            </h3>
            <span className="text-xs text-slate-400 font-mono">Live Sync Active</span>
          </div>

          <div className="space-y-3 max-h-60 overflow-y-auto pr-2">
            {logs.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Waiting for blockchain event transactions...</p>
            ) : (
              logs.map((log) => (
                <div
                  key={log.id}
                  className="bg-slate-900/60 border border-slate-700/40 p-3 rounded-lg flex items-center justify-between text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-1.5 bg-blue-500/10 border border-blue-500/20 text-blue-400 rounded">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="font-semibold text-slate-200">{log.eventType}</div>
                      <div className="text-slate-400 font-mono text-[11px]">Asset: {log.assetId}</div>
                    </div>
                  </div>

                  <div className="text-right">
                    <div className="font-mono text-emerald-400 text-[11px] flex items-center gap-1">
                      <span>Tx: {log.txHash.slice(0, 18)}...</span>
                      <ArrowUpRight className="w-3 h-3" />
                    </div>
                    <div className="text-slate-500 text-[10px]">{new Date(log.timestamp).toLocaleTimeString()}</div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 py-4 px-6 text-center text-xs text-slate-500">
        KrishiBlock Platform • Powered by Citi Sandbox API & NPCI Drunix (Hyperledger Fabric) Protocol
      </footer>
    </div>
  );
}
