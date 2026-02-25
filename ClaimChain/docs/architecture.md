# ClaimChain Architecture

## System Overview

ClaimChain is a decentralized health insurance claim processing platform built on Polygon blockchain. The system automates claim verification, approval, and payouts using smart contracts.

## Components

### 1. Smart Contracts Layer

#### PolicyRegistry.sol
Manages all insurance-related data:
- Patient registration and identity
- Policy creation and management
- Coverage tracking
- Procedure coverage verification

**Key Functions:**
- `registerPatient()` - Patient self-registration
- `createPolicy()` - Insurer creates policy for patient
- `isPolicyValid()` - Check if policy is active
- `isProcedureCovered()` - Verify procedure coverage
- `getRemainingCoverage()` - Get available coverage

#### ClaimProcessor.sol
Handles the claim lifecycle:
- Claim submission
- Auto-verification
- Manual review
- Approval/rejection
- Dispute handling

**Key Functions:**
- `submitClaim()` - Submit new claim
- `approveClaim()` - Approve with amount
- `rejectClaim()` - Reject with reason
- `disputeClaim()` - Patient disputes rejection
- `processPayout()` - Trigger payment

#### PayoutManager.sol
Manages financial operations:
- Treasury management
- USDC deposits/withdrawals
- Claim payouts
- Financial tracking

**Key Functions:**
- `deposit()` - Add funds to treasury
- `processPayout()` - Execute payment
- `getBalance()` - Check treasury balance

#### MockUSDC.sol
Test stablecoin for development:
- ERC20 token with 6 decimals
- Faucet function for testing
- Mint capability for owner

### 2. Frontend Layer

Built with Next.js 14 App Router:

```
frontend/
├── app/
│   ├── page.tsx          # Landing page
│   ├── patient/          # Patient portal
│   │   ├── page.tsx      # Dashboard
│   │   ├── claims/       # Claims management
│   │   └── policies/     # Policy viewing
│   ├── hospital/         # Hospital portal
│   ├── insurer/          # Admin dashboard
│   └── auditor/          # Read-only view
├── components/
│   ├── ui/               # Reusable UI components
│   └── layout/           # Layout components
└── lib/
    ├── contracts.ts      # Contract ABIs & addresses
    ├── wagmi.ts          # Web3 configuration
    └── utils.ts          # Helper functions
```

### 3. Web3 Integration

Using wagmi + viem for blockchain interaction:
- Wallet connection (MetaMask, WalletConnect)
- Contract reads (useReadContract)
- Contract writes (useWriteContract)
- Transaction tracking

## Data Flow

### Claim Submission Flow

```
Patient/Hospital
      │
      ▼
┌─────────────────────┐
│  submitClaim()      │
│  - policyId         │
│  - procedureCode    │
│  - amount           │
│  - documentHash     │
└─────────┬───────────┘
          │
          ▼
┌─────────────────────┐
│  Validation         │
│  - Policy valid?    │
│  - Not duplicate?   │
│  - Has coverage?    │
└─────────┬───────────┘
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
┌───────┐  ┌────────────┐
│ Auto  │  │  Manual    │
│Approve│  │  Review    │
└───┬───┘  └─────┬──────┘
    │            │
    └─────┬──────┘
          │
          ▼
┌─────────────────────┐
│  processPayout()    │
│  - Check treasury   │
│  - Transfer USDC    │
│  - Update records   │
└─────────────────────┘
```

## Security Model

### Access Control

```
DEFAULT_ADMIN_ROLE
      │
      ├── INSURER_ROLE
      │     ├── Create policies
      │     ├── Approve/reject claims
      │     └── Process payouts
      │
      ├── HOSPITAL_ROLE
      │     └── Submit claims for patients
      │
      └── AUDITOR_ROLE
            └── Read-only access
```

### Protection Mechanisms

1. **ReentrancyGuard** - Prevents reentrancy attacks
2. **AccessControl** - Role-based permissions
3. **Input Validation** - All inputs validated
4. **Duplicate Prevention** - Claim hashing

## Scalability Considerations

### Current Design
- Suitable for demo/MVP
- Single chain deployment
- On-chain storage

### Production Recommendations
1. **Off-chain Storage** - Store documents on IPFS
2. **Indexing** - Use The Graph for queries
3. **Multi-chain** - Deploy on multiple L2s
4. **Upgradability** - Proxy pattern for upgrades

## Gas Optimization

1. Batch operations where possible
2. Use events for historical data
3. Minimize storage writes
4. Pack struct variables

## Integration Points

### Oracles (Future)
- Price feeds for claim validation
- Hospital verification
- External data sources

### IPFS
- Document storage
- Medical records (encrypted)
- Claim evidence

### External APIs
- Hospital systems integration
- Insurance provider APIs
- Identity verification

## Deployment Architecture

```
┌──────────────────────────────────────────────┐
│                  Vercel/Netlify              │
│              (Frontend Hosting)              │
└───────────────────────┬──────────────────────┘
                        │
                        │ HTTPS
                        │
┌───────────────────────┴──────────────────────┐
│                User Browser                   │
│          (MetaMask / WalletConnect)          │
└───────────────────────┬──────────────────────┘
                        │
                        │ JSON-RPC
                        │
┌───────────────────────┴──────────────────────┐
│             Polygon Amoy Testnet             │
│          (or Polygon Mainnet for prod)       │
│  ┌────────────────────────────────────────┐  │
│  │         Smart Contracts                 │  │
│  │  PolicyRegistry | ClaimProcessor       │  │
│  │  PayoutManager  | USDC Token           │  │
│  └────────────────────────────────────────┘  │
└──────────────────────────────────────────────┘
```
