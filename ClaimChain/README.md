# ClaimChain

<div align="center">
  <img src="docs/logo.png" alt="ClaimChain Logo" width="120" />

  **Automated Health Insurance Claims on Blockchain**

  [![Solidity](https://img.shields.io/badge/Solidity-0.8.20-blue)](https://soliditylang.org/)
  [![Next.js](https://img.shields.io/badge/Next.js-14-black)](https://nextjs.org/)
  [![Polygon](https://img.shields.io/badge/Network-Polygon%20Amoy-purple)](https://polygon.technology/)
  [![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
</div>

---

## Overview

ClaimChain is a blockchain-powered health insurance claim processing system that automates claim verification, approval, and payouts using smart contracts. Built on Polygon network for low fees and fast transactions.

### Key Features

- **Automated Claim Processing** - Smart contracts automatically verify eligibility and process claims
- **Fraud Prevention** - Duplicate detection, on-chain audit trail, tamper-proof records
- **Multi-Role Access** - Separate portals for Patients, Hospitals, Insurers, and Auditors
- **Instant Payouts** - Approved claims are paid out immediately in USDC
- **Transparent** - All transactions are recorded on the blockchain

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                    │
├─────────────┬─────────────┬──────────────┬─────────────────┤
│   Patient   │   Hospital  │   Insurer    │     Auditor     │
│   Portal    │   Portal    │    Admin     │   (Read-Only)   │
└──────┬──────┴──────┬──────┴──────┬───────┴────────┬────────┘
       │             │             │                │
       └─────────────┴──────┬──────┴────────────────┘
                            │ Web3 (wagmi/viem)
       ┌────────────────────┴────────────────────┐
       │           Polygon Amoy Network           │
       ├─────────────────────────────────────────┤
       │  ┌──────────────┐  ┌──────────────────┐ │
       │  │PolicyRegistry│  │  ClaimProcessor  │ │
       │  └──────────────┘  └──────────────────┘ │
       │  ┌──────────────┐  ┌──────────────────┐ │
       │  │PayoutManager │  │    MockUSDC      │ │
       │  └──────────────┘  └──────────────────┘ │
       └─────────────────────────────────────────┘
```

---

## Smart Contracts

| Contract | Description |
|----------|-------------|
| **PolicyRegistry.sol** | Manages patient registration, insurance policies, and coverage details |
| **ClaimProcessor.sol** | Handles claim submission, verification, approval/rejection, and dispute resolution |
| **PayoutManager.sol** | Manages treasury, processes USDC payouts to patients and hospitals |
| **MockUSDC.sol** | Test USDC token for demo purposes (includes faucet function) |

---

## Tech Stack

### Smart Contracts
- Solidity 0.8.20
- Hardhat
- OpenZeppelin Contracts

### Frontend
- Next.js 14 (App Router)
- TypeScript
- TailwindCSS
- wagmi + viem (Web3)
- Framer Motion (animations)
- Recharts (analytics)

### Blockchain
- Polygon Amoy Testnet
- USDC (Mock for testnet)

---

## Getting Started

### Prerequisites

- Node.js >= 18
- npm or yarn
- MetaMask wallet
- Git

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/yourusername/claimchain.git
   cd claimchain
   ```

2. **Install smart contract dependencies**
   ```bash
   npm install
   ```

3. **Install frontend dependencies**
   ```bash
   cd frontend
   npm install
   cd ..
   ```

4. **Set up environment variables**
   ```bash
   cp .env.example .env
   cp frontend/.env.example frontend/.env.local
   ```

5. **Add your private key to `.env`** (for deployment)
   ```
   PRIVATE_KEY=your_private_key_here
   ```

### Local Development

1. **Start local Hardhat node**
   ```bash
   npm run node
   ```

2. **Deploy contracts (new terminal)**
   ```bash
   npm run deploy:local
   ```

3. **Copy contract addresses to frontend `.env.local`**

4. **Start frontend**
   ```bash
   cd frontend
   npm run dev
   ```

5. **Open http://localhost:3000**

### Testnet Deployment

1. **Get test MATIC from faucet**
   - Visit: https://faucet.polygon.technology/
   - Select "Polygon Amoy"
   - Enter your wallet address

2. **Deploy to Polygon Amoy**
   ```bash
   npm run deploy:amoy
   ```

3. **Update frontend `.env.local`** with deployed addresses

4. **Build and deploy frontend**
   ```bash
   cd frontend
   npm run build
   ```

---

## User Roles

### Patient
- Register with wallet
- View insurance policies
- Submit claims
- Track claim status
- Receive payouts

### Hospital
- Submit claims on behalf of patients
- Track submitted claims
- Receive direct payouts

### Insurer (Admin)
- Create insurance policies
- Review and approve/reject claims
- Process payouts
- Manage hospitals and treasury

### Auditor
- Read-only access to all data
- View analytics and reports
- Audit claim history

---

## Claim Flow

```
1. Patient/Hospital submits claim
         │
         ▼
2. ClaimProcessor validates:
   ├── Policy active?
   ├── Procedure covered?
   ├── Within coverage limit?
   └── Not duplicate?
         │
         ▼
3. Auto-approved OR Manual Review
         │
         ▼
4. Insurer approves/rejects
         │
         ▼
5. PayoutManager processes payment
         │
         ▼
6. USDC transferred to recipient
```

---

## API Reference

### PolicyRegistry

```solidity
// Register as a patient
function registerPatient(string patientId, string name) external

// Create policy (insurer only)
function createPolicy(
    address patient,
    string policyNumber,
    CoverageType coverageType,
    uint256 maxCoverage,
    uint256 deductible,
    uint256 copayPercentage,
    uint256 durationDays,
    string[] coveredProcedures
) external returns (uint256)

// Check policy validity
function isPolicyValid(uint256 policyId) external view returns (bool)
```

### ClaimProcessor

```solidity
// Submit a claim
function submitClaim(
    uint256 policyId,
    string procedureCode,
    string description,
    uint256 claimAmount,
    string documentHash,
    bool isEmergency
) external returns (uint256)

// Approve claim (insurer only)
function approveClaim(uint256 claimId, uint256 approvedAmount) external

// Reject claim (insurer only)
function rejectClaim(uint256 claimId, RejectionReason reason, string note) external

// Process payout (insurer only)
function processPayout(uint256 claimId) external
```

---

## Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npx hardhat test test/ClaimChain.test.js
```

---

## Project Structure

```
ClaimChain/
├── contracts/
│   ├── PolicyRegistry.sol
│   ├── ClaimProcessor.sol
│   ├── PayoutManager.sol
│   └── MockUSDC.sol
├── scripts/
│   ├── deploy.js
│   └── seed-data.js
├── test/
│   └── ClaimChain.test.js
├── frontend/
│   ├── app/
│   │   ├── patient/
│   │   ├── hospital/
│   │   ├── insurer/
│   │   └── auditor/
│   ├── components/
│   │   ├── ui/
│   │   └── layout/
│   ├── lib/
│   │   ├── contracts.ts
│   │   ├── wagmi.ts
│   │   └── utils.ts
│   └── public/
├── docs/
├── hardhat.config.js
├── package.json
└── README.md
```

---

## Security Considerations

- **Access Control**: Role-based permissions using OpenZeppelin AccessControl
- **Reentrancy Protection**: All state-changing functions use ReentrancyGuard
- **Input Validation**: All inputs are validated before processing
- **Duplicate Prevention**: Claims are hashed to prevent duplicate submissions

### Production Recommendations

1. Professional smart contract audit
2. Multi-sig wallet for admin functions
3. Time-locks for critical operations
4. Rate limiting for claim submissions
5. Oracle integration for external data verification

---

## Demo

### Live Demo
[Coming Soon]

### Video Walkthrough
[Coming Soon]

### Screenshots

<details>
<summary>View Screenshots</summary>

#### Landing Page
![Landing Page](docs/screenshots/landing.png)

#### Patient Dashboard
![Patient Dashboard](docs/screenshots/patient-dashboard.png)

#### Claim Submission
![Claim Submission](docs/screenshots/claim-form.png)

#### Insurer Admin
![Insurer Admin](docs/screenshots/insurer-dashboard.png)

</details>

---

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## Acknowledgments

- [OpenZeppelin](https://openzeppelin.com/) for secure contract libraries
- [Polygon](https://polygon.technology/) for the L2 network
- [Hardhat](https://hardhat.org/) for development environment
- [wagmi](https://wagmi.sh/) for React hooks

---

## Contact

For questions or support, please open an issue or contact the maintainers.

---

<div align="center">
  <strong>Built with ❤️ for Healthcare Innovation</strong>
</div>
