const hre = require("hardhat");

/**
 * Seeds the deployed contracts with sample data for demo purposes
 * Run after deployment: npx hardhat run scripts/seed-data.js --network <network>
 */
async function main() {
  console.log("🌱 Seeding ClaimChain with demo data...\n");

  const [deployer, hospital, patient1, patient2] = await hre.ethers.getSigners();

  // Contract addresses - UPDATE THESE after deployment
  const MOCK_USDC_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_MOCK_USDC;
  const POLICY_REGISTRY_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_POLICY_REGISTRY;
  const CLAIM_PROCESSOR_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_CLAIM_PROCESSOR;
  const PAYOUT_MANAGER_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_PAYOUT_MANAGER;

  if (!MOCK_USDC_ADDRESS || !POLICY_REGISTRY_ADDRESS) {
    console.log("⚠️  Please set contract addresses in .env file first!");
    console.log("   Run deployment script and copy the addresses.");
    process.exit(1);
  }

  // Get contract instances
  const mockUSDC = await hre.ethers.getContractAt("MockUSDC", MOCK_USDC_ADDRESS);
  const policyRegistry = await hre.ethers.getContractAt("PolicyRegistry", POLICY_REGISTRY_ADDRESS);
  const claimProcessor = await hre.ethers.getContractAt("ClaimProcessor", CLAIM_PROCESSOR_ADDRESS);

  console.log("📍 Using accounts:");
  console.log("   Deployer/Insurer:", deployer.address);
  console.log("   Hospital:", hospital.address);
  console.log("   Patient 1:", patient1.address);
  console.log("   Patient 2:", patient2.address);
  console.log("");

  // 1. Add Hospital role
  console.log("1️⃣  Adding hospital role...");
  await policyRegistry.addHospital(hospital.address);
  await claimProcessor.addHospital(hospital.address);
  console.log("   ✅ Hospital role granted to:", hospital.address);

  // 2. Register Patients
  console.log("\n2️⃣  Registering patients...");

  await policyRegistry.connect(patient1).registerPatient("PAT001", "John Doe");
  console.log("   ✅ Patient 1 registered: John Doe (PAT001)");

  await policyRegistry.connect(patient2).registerPatient("PAT002", "Jane Smith");
  console.log("   ✅ Patient 2 registered: Jane Smith (PAT002)");

  // 3. Create Policies
  console.log("\n3️⃣  Creating insurance policies...");

  // Policy 1 - Premium coverage for Patient 1
  const coveredProcedures1 = ["99213", "99214", "99215", "90834", "90837", "99396"];
  await policyRegistry.createPolicy(
    patient1.address,
    "POL-2024-001",
    3, // Comprehensive
    hre.ethers.parseUnits("50000", 6), // 50,000 USDC max coverage
    hre.ethers.parseUnits("500", 6), // 500 USDC deductible
    20, // 20% copay
    365, // 1 year
    coveredProcedures1
  );
  console.log("   ✅ Policy 1 created: Comprehensive plan for John Doe");

  // Policy 2 - Basic coverage for Patient 2
  const coveredProcedures2 = ["99213", "99214", "90834"];
  await policyRegistry.createPolicy(
    patient2.address,
    "POL-2024-002",
    0, // Basic
    hre.ethers.parseUnits("10000", 6), // 10,000 USDC max coverage
    hre.ethers.parseUnits("1000", 6), // 1,000 USDC deductible
    30, // 30% copay
    365, // 1 year
    coveredProcedures2
  );
  console.log("   ✅ Policy 2 created: Basic plan for Jane Smith");

  // 4. Give patients some USDC for testing
  console.log("\n4️⃣  Distributing test USDC to patients...");
  await mockUSDC.mint(patient1.address, hre.ethers.parseUnits("5000", 6));
  await mockUSDC.mint(patient2.address, hre.ethers.parseUnits("5000", 6));
  await mockUSDC.mint(hospital.address, hre.ethers.parseUnits("10000", 6));
  console.log("   ✅ Distributed 5,000 USDC to each patient");
  console.log("   ✅ Distributed 10,000 USDC to hospital");

  // 5. Create sample claims
  console.log("\n5️⃣  Creating sample claims...");

  // Claim 1 - Auto-approved claim from Patient 1
  await claimProcessor.connect(patient1).submitClaim(
    1, // policyId
    "99213", // Office visit
    "Annual checkup - routine examination",
    hre.ethers.parseUnits("250", 6), // 250 USDC
    "QmXyz123...ipfsHash1", // IPFS document hash
    false // not emergency
  );
  console.log("   ✅ Claim 1 submitted: Office visit ($250)");

  // Claim 2 - Larger claim from hospital for Patient 1
  await claimProcessor.connect(hospital).submitClaim(
    1, // policyId
    "90837", // Psychotherapy 60min
    "Mental health therapy session - 60 minutes",
    hre.ethers.parseUnits("300", 6), // 300 USDC
    "QmXyz123...ipfsHash2",
    false
  );
  console.log("   ✅ Claim 2 submitted: Therapy session ($300)");

  // Claim 3 - Claim from Patient 2
  await claimProcessor.connect(patient2).submitClaim(
    2, // policyId
    "99214", // Office visit - moderate complexity
    "Follow-up consultation for ongoing treatment",
    hre.ethers.parseUnits("400", 6), // 400 USDC
    "QmXyz123...ipfsHash3",
    false
  );
  console.log("   ✅ Claim 3 submitted: Follow-up consultation ($400)");

  // 6. Process some claims
  console.log("\n6️⃣  Processing claims...");

  // Approve claim 2 manually
  await claimProcessor.approveClaim(2, hre.ethers.parseUnits("240", 6)); // Approved for 240 after calculations
  console.log("   ✅ Claim 2 approved for $240");

  // Process payout for approved claims
  console.log("\n7️⃣  Processing payouts...");

  // Get stats
  const stats = await claimProcessor.getStats();
  console.log("\n📊 Claim Statistics:");
  console.log("   Total Claims:", stats.totalClaims.toString());
  console.log("   Approved:", stats.approvedClaims.toString());
  console.log("   Rejected:", stats.rejectedClaims.toString());
  console.log("   Pending:", stats.pendingClaims.toString());

  console.log("\n🎉 Seeding complete!");
  console.log("\n📝 Demo accounts for testing:");
  console.log("   Patient 1 (John Doe):", patient1.address);
  console.log("   Patient 2 (Jane Smith):", patient2.address);
  console.log("   Hospital:", hospital.address);
  console.log("   Insurer/Admin:", deployer.address);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
