# 🌾 KrishiBlock

> **Agricultural RWA Tokenization & Instant Credit Disbursement Platform**  
> *Built for NPCI Drunix Hackathon on Hyperledger Fabric*

---

## 📌 Executive Summary

**KrishiBlock** is a next-generation agricultural fintech monorepo platform that tokenizes physical crop deposits (Real-World Assets / RWAs) into fractionalized digital assets on the **NPCI Drunix (Hyperledger Fabric)** permissioned blockchain.

By connecting licensed agricultural warehouses, automated credit underwriting (**Citi Sandbox API**), and instant **NPCI Drunix UPI T+0 fast payment rails**, KrishiBlock enables farmers to obtain instant credit against stored produce within seconds—eliminating predatory middlemen and paper-based loan delays.

---

## 🎯 Problem & Solution Statement

### The Problem
* **Liquidity Freeze for Farmers**: Indian farmers face a 3–6 week delay obtaining crop collateralized bank credit after harvest.
* **Lack of Verifiable Collateral**: Banks lack real-time visibility into warehouse inventory authenticity and grade quality.
* **High Interest & Predatory Lending**: Due to credit opacity, informal lenders charge farmers exorbitant interest rates (24% - 36% p.a.).

### The Solution
* **RWA Tokenization**: Warehouse agents verify stored produce (weight, grade, commodity) and mint a tamper-proof `KrishiAssetToken` on Hyperledger Fabric.
* **Automated Citi Underwriting**: Loan-to-Value (LTV) ratio (up to 75%) and risk scoring are calculated automatically via Citi Sandbox rules engine.
* **Blockchain Escrow**: RWA tokens are pledged into smart contract escrow (`PledgeAsset`), guaranteeing collateral lock for the lender.
* **NPCI Drunix UPI T+0 Disbursement**: Approved credit is transferred directly into the farmer's UPI VPA in real-time.

---

## 📈 Expected Impact & Key Performance Indicators (KPIs)

### 1. 🌾 Impact on Farmers & Rural Economy
| Metric | Before KrishiBlock | With KrishiBlock | Impact Gain |
| :--- | :--- | :--- | :--- |
| **Credit Disburse Speed** | 3 to 6 Weeks | **< 30 Seconds (T+0)** | **> 99.9% Time Reduction** |
| **Effective Interest Rate** | 24% – 36% p.a. (Informal) | **8.5% p.a. (Citi Bank)** | **~70% Interest Cost Saved** |
| **Collateral Value Access** | 30% – 40% (Post-haircut) | **Up to 75% LTV** | **2x Working Capital Access** |
| **Distress Selling** | High (Immediate sale needed) | **Zero** (Hold crop for price peak) | **15% – 25% Higher Yield Income** |

### 2. 🏛 Impact on Banking & Financial Institutions (Citi)
* **Zero Collateral Fraud**: Smart contract escrow prevents double-pledging or phantom warehouse inventory.
* **90% Lower Underwriting Overhead**: Automated Citi Sandbox credit evaluation reduces manual verification costs from ~₹2,500 per loan to < ₹50.
* **Instant Risk Monitoring**: Real-time CouchDB ledger audit stream provides instant visibility into overall agricultural exposure.

### 3. 🇮🇳 Impact on National Ecosystem (NPCI Drunix & RBI)
* **National Blueprint**: Demonstrates how permissioned DLT (Hyperledger Fabric) combined with NPCI UPI payment rails can digitize India's ₹20+ Lakh Crore agricultural credit market.
* **Regulatory Transparency**: Real-time audit feeds for RBI and NABARD monitoring agricultural credit flow across states.

---

## 🏗 System Architecture & Tech Stack

```text
                               ┌──────────────────────────────────────────┐
                               │       Mobile App (Expo / React Native)   │
                               │   Warehouse Agent  │  Farmer Portal      │
                               └────────────────────┬─────────────────────┘
                                                    │ REST API
                                                    ▼
                               ┌──────────────────────────────────────────┐
                               │           Node.js Express Backend        │
                               │    (TypeScript + Prisma YugabyteDB)      │
                               └─────────┬──────────────────┬─────────────┘
                                         │                  │
               ┌─────────────────────────┴────┐        ┌────┴─────────────────────────┐
               │  Fabric Gateway SDK          │        │  Mock Integration Services   │
               │  (Hyperledger Fabric)        │        │  • Citi Sandbox Underwriting │
               └──────────────┬───────────────┘        │  • NPCI Drunix UPI Gateway   │
                              │                        └──────────────────────────────┘
                              ▼
┌─────────────────────────────────────────────────────────┐
│       Hyperledger Fabric Network (NPCI Drunix)           │
│  Channel: drunix-channel | Chaincode: KrishiAssetToken  │
│  State Functions: MintAsset | PledgeAsset | SettleAsset │
└─────────────────────────────────────────────────────────┘
```

### Component Stack
| Module | Technology Stack | Description |
| :--- | :--- | :--- |
| **`/blockchain`** | Hyperledger Fabric, TypeScript, `fabric-contract-api` | Smart contract (`KrishiAssetToken`) for RWA lifecycle management. |
| **`/backend`** | Node.js, Express, TypeScript, Prisma, YugabyteDB/PostgreSQL | REST API server, Fabric Gateway SDK, Citi Underwriting & NPCI UPI services. |
| **`/web-dashboard`** | React 18, Vite, Tailwind CSS, Recharts, Lucide Icons | Institutional banker portal for Citi to audit collateral and disburse loans. |
| **`/mobile-app`** | Expo, React Native, TypeScript | Mobile app for Warehouse Agents (minting) and Farmers (1-click loans). |
| **`/scripts`** | Bash (Ubuntu optimized) | Automated script for environment setup, Fabric test-network & chaincode startup. |

---

## 🔄 Loan Lifecycle Sequence Diagram (Mermaid.js)

```mermaid
sequenceDiagram
    autonumber
    actor WA as Warehouse Agent
    actor F as Farmer
    participant MA as Mobile App (Expo)
    participant BE as Express API Server
    participant CB as Citi Sandbox Service
    participant HF as Fabric Blockchain (Drunix)
    participant UPI as NPCI UPI Gateway
    participant DB as Citi Web Dashboard

    %% Phase 1: Asset Minting
    rect rgb(15, 23, 42)
    note right of WA: Phase 1: RWA Tokenization
    WA->>MA: Enter Crop Deposit (Wheat, 5000kg, Grade A)
    MA->>BE: POST /api/assets/mint
    BE->>HF: Invoke Chaincode: MintAsset()
    HF-->>BE: Asset Minted (ID: RWA-WHT-984210) & Emit Event
    BE-->>MA: Return RWA Token Details
    end

    %% Phase 2: Loan Request & Underwriting
    rect rgb(30, 41, 59)
    note right of F: Phase 2: Automated Underwriting & Pledge
    F->>MA: Click "1-Click Instant Loan Request"
    MA->>BE: POST /api/loans/request
    BE->>CB: evaluateLoanUnderwriting(Asset Value, LTV=70%)
    CB-->>BE: Underwriting Approved (Citi Ref: CITI-RWA-9921)
    BE->>HF: Invoke Chaincode: PledgeAsset(lenderId, loanAmount)
    HF-->>BE: Asset Escrowed (Status: PLEDGED)
    BE-->>MA: Return Loan Underwritten Confirmation
    end

    %% Phase 3: Instant T+0 Disbursement
    rect rgb(6, 78, 59)
    note right of DB: Phase 3: NPCI T+0 Settlement
    DB->>BE: POST /api/loans/disburse (Triggered by Bank/System)
    BE->>UPI: disburseInstantCredit(Farmer VPA, Amount)
    UPI-->>BE: T+0 Success (TxID: UPI-NPCI-882910)
    BE-->>DB: Update Dashboard Real-Time Audit Stream
    end
```

---

## 🚀 Step-by-Step Local Execution Guide

### Prerequisites
* **Windows 10 / 11** (Native PowerShell or WSL2) or **Ubuntu 20.04+**
* Node.js >= v18.x ([Download Node.js](https://nodejs.org))
* Docker Desktop (Optional: for running live Hyperledger Fabric containers)

---

### Option A: Native Windows (PowerShell / CMD)

You can run the entire stack natively on Windows without needing Linux:

1. **Install All Monorepo Dependencies**:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\scripts\setup.ps1
   ```
   *or via npm:*
   ```cmd
   npm run install:all
   npm run build:chaincode
   ```

2. **Start Express Backend Server**:
   ```powershell
   npm run dev:backend
   ```
   > Running on `http://localhost:5000` (Backend automatically uses high-fidelity gateway fallback if live Fabric docker peer is not running).

3. **Start Citi Bank Web Dashboard**:
   ```powershell
   npm run dev:web
   ```
   > Dashboard running on `http://localhost:3000`

4. **Start Farmer Mobile App (Expo)**:
   ```powershell
   npm run dev:mobile
   ```

---

### Option B: Linux / WSL2 (Hyperledger Fabric Network)

To run the live Hyperledger Fabric test network inside **WSL2 Ubuntu** or **Ubuntu Linux**:

```bash
chmod +x scripts/setup.sh
./scripts/setup.sh
```

* Press `w` to open in web browser mode, or scan the QR code with **Expo Go** on your physical mobile device.

---

## 🧪 API Endpoints Reference

### Assets API
* **`POST /api/assets/mint`**: Tokenizes warehouse crop receipt on chaincode.
  ```json
  {
    "farmerId": "FARM-8821",
    "farmerName": "Rajesh Farmer",
    "commodity": "Wheat",
    "weightKg": 5000,
    "grade": "Grade A",
    "warehouseId": "WH-PUNJAB-01",
    "estimatedValueINR": 125000
  }
  ```
* **`GET /api/assets`**: Fetches all tokenized RWAs from blockchain state.

### Loans API
* **`POST /api/loans/request`**: Performs Citi underwriting & pledges collateral.
  ```json
  {
    "farmerId": "FARM-8821",
    "farmerVpa": "farmer@upi",
    "assetId": "RWA-WHT-984210",
    "requestedAmountINR": 87500
  }
  ```
* **`POST /api/loans/disburse`**: Executes T+0 instant credit disbursement via NPCI UPI.
  ```json
  {
    "loanId": "LOAN-984210"
  }
  ```
* **`GET /api/loans`**: Returns list of all active loans.
* **`GET /api/logs`**: Returns real-time blockchain event audit logs.

---

## 🛡 Security & Compliance
* **Permissioned Ledger**: Access restricted to verified warehouse nodes, partner banks (Citi), and NPCI payment gateways via MSP certificates.
* **Immutability**: Every asset minting, pledge, and settlement transaction is cryptographically signed and stored in Fabric World State.

---

## 📜 License
Developed for NPCI Drunix Hackathon. Open Source under Apache-2.0 License.
