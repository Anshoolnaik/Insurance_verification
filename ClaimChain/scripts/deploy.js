const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting ClaimChain deployment...\n");

  const [deployer] = await hre.ethers.getSigners();
  console.log("📍 Deploying contracts with account:", deployer.address);
  console.log("💰 Account balance:", (await hre.ethers.provider.getBalance(deployer.address)).toString());
  console.log("");

  // 1. Deploy MockUSDC
  console.log("1️⃣  Deploying MockUSDC...");
  const MockUSDC = await hre.ethers.getContractFactory("MockUSDC");
  const mockUSDC = await MockUSDC.deploy();
  await mockUSDC.waitForDeployment();
  const mockUSDCAddress = await mockUSDC.getAddress();
  console.log("   ✅ MockUSDC deployed to:", mockUSDCAddress);

  // 2. Deploy PolicyRegistry
  console.log("\n2️⃣  Deploying PolicyRegistry...");
  const PolicyRegistry = await hre.ethers.getContractFactory("PolicyRegistry");
  const policyRegistry = await PolicyRegistry.deploy();
  await policyRegistry.waitForDeployment();
  const policyRegistryAddress = await policyRegistry.getAddress();
  console.log("   ✅ PolicyRegistry deployed to:", policyRegistryAddress);

  // 3. Deploy ClaimProcessor
  console.log("\n3️⃣  Deploying ClaimProcessor...");
  const ClaimProcessor = await hre.ethers.getContractFactory("ClaimProcessor");
  const claimProcessor = await ClaimProcessor.deploy(policyRegistryAddress);
  await claimProcessor.waitForDeployment();
  const claimProcessorAddress = await claimProcessor.getAddress();
  console.log("   ✅ ClaimProcessor deployed to:", claimProcessorAddress);

  // 4. Deploy PayoutManager
  console.log("\n4️⃣  Deploying PayoutManager...");
  const PayoutManager = await hre.ethers.getContractFactory("PayoutManager");
  const payoutManager = await PayoutManager.deploy(mockUSDCAddress);
  await payoutManager.waitForDeployment();
  const payoutManagerAddress = await payoutManager.getAddress();
  console.log("   ✅ PayoutManager deployed to:", payoutManagerAddress);

  // 5. Configure contracts
  console.log("\n5️⃣  Configuring contracts...");

  // Set PayoutManager in ClaimProcessor
  await claimProcessor.setPayoutManager(payoutManagerAddress);
  console.log("   ✅ PayoutManager set in ClaimProcessor");

  // Grant PROCESSOR_ROLE to ClaimProcessor in PayoutManager
  await payoutManager.setProcessor(claimProcessorAddress);
  console.log("   ✅ ClaimProcessor granted PROCESSOR_ROLE in PayoutManager");

  // Grant INSURER_ROLE to ClaimProcessor in PolicyRegistry (for recording coverage usage)
  const INSURER_ROLE = await policyRegistry.INSURER_ROLE();
  await policyRegistry.grantRole(INSURER_ROLE, claimProcessorAddress);
  console.log("   ✅ ClaimProcessor granted INSURER_ROLE in PolicyRegistry");

  // 6. Fund PayoutManager with initial USDC (for demo)
  console.log("\n6️⃣  Funding PayoutManager for demo...");
  const fundAmount = hre.ethers.parseUnits("100000", 6); // 100,000 USDC
  await mockUSDC.approve(payoutManagerAddress, fundAmount);
  await payoutManager.deposit(fundAmount);
  console.log("   ✅ PayoutManager funded with 100,000 USDC");

  // Print summary
  console.log("\n" + "=".repeat(60));
  console.log("📋 DEPLOYMENT SUMMARY");
  console.log("=".repeat(60));
  console.log(`MockUSDC:        ${mockUSDCAddress}`);
  console.log(`PolicyRegistry:  ${policyRegistryAddress}`);
  console.log(`ClaimProcessor:  ${claimProcessorAddress}`);
  console.log(`PayoutManager:   ${payoutManagerAddress}`);
  console.log("=".repeat(60));

  // Generate .env content
  console.log("\n📝 Add these to your frontend .env.local file:");
  console.log("=".repeat(60));
  console.log(`NEXT_PUBLIC_CONTRACT_MOCK_USDC=${mockUSDCAddress}`);
  console.log(`NEXT_PUBLIC_CONTRACT_POLICY_REGISTRY=${policyRegistryAddress}`);
  console.log(`NEXT_PUBLIC_CONTRACT_CLAIM_PROCESSOR=${claimProcessorAddress}`);
  console.log(`NEXT_PUBLIC_CONTRACT_PAYOUT_MANAGER=${payoutManagerAddress}`);
  console.log("=".repeat(60));

  // Verify contracts on Polygonscan (if not localhost)
  if (hre.network.name !== "localhost" && hre.network.name !== "hardhat") {
    console.log("\n🔍 Verifying contracts on Polygonscan...");

    try {
      await hre.run("verify:verify", {
        address: mockUSDCAddress,
        constructorArguments: [],
      });
      console.log("   ✅ MockUSDC verified");
    } catch (e) {
      console.log("   ⚠️  MockUSDC verification failed:", e.message);
    }

    try {
      await hre.run("verify:verify", {
        address: policyRegistryAddress,
        constructorArguments: [],
      });
      console.log("   ✅ PolicyRegistry verified");
    } catch (e) {
      console.log("   ⚠️  PolicyRegistry verification failed:", e.message);
    }

    try {
      await hre.run("verify:verify", {
        address: claimProcessorAddress,
        constructorArguments: [policyRegistryAddress],
      });
      console.log("   ✅ ClaimProcessor verified");
    } catch (e) {
      console.log("   ⚠️  ClaimProcessor verification failed:", e.message);
    }

    try {
      await hre.run("verify:verify", {
        address: payoutManagerAddress,
        constructorArguments: [mockUSDCAddress],
      });
      console.log("   ✅ PayoutManager verified");
    } catch (e) {
      console.log("   ⚠️  PayoutManager verification failed:", e.message);
    }
  }

  console.log("\n🎉 Deployment complete!");

  return {
    mockUSDC: mockUSDCAddress,
    policyRegistry: policyRegistryAddress,
    claimProcessor: claimProcessorAddress,
    payoutManager: payoutManagerAddress,
  };
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
