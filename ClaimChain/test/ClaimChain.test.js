const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("ClaimChain", function () {
  let mockUSDC, policyRegistry, claimProcessor, payoutManager;
  let deployer, insurer, hospital, patient, auditor;

  const USDC_DECIMALS = 6;
  const parseUSDC = (amount) => ethers.parseUnits(amount.toString(), USDC_DECIMALS);

  beforeEach(async function () {
    [deployer, insurer, hospital, patient, auditor] = await ethers.getSigners();

    // Deploy MockUSDC
    const MockUSDC = await ethers.getContractFactory("MockUSDC");
    mockUSDC = await MockUSDC.deploy();
    await mockUSDC.waitForDeployment();

    // Deploy PolicyRegistry
    const PolicyRegistry = await ethers.getContractFactory("PolicyRegistry");
    policyRegistry = await PolicyRegistry.deploy();
    await policyRegistry.waitForDeployment();

    // Deploy ClaimProcessor
    const ClaimProcessor = await ethers.getContractFactory("ClaimProcessor");
    claimProcessor = await ClaimProcessor.deploy(await policyRegistry.getAddress());
    await claimProcessor.waitForDeployment();

    // Deploy PayoutManager
    const PayoutManager = await ethers.getContractFactory("PayoutManager");
    payoutManager = await PayoutManager.deploy(await mockUSDC.getAddress());
    await payoutManager.waitForDeployment();

    // Configure contracts
    await claimProcessor.setPayoutManager(await payoutManager.getAddress());
    await payoutManager.setProcessor(await claimProcessor.getAddress());

    // Grant INSURER_ROLE to ClaimProcessor in PolicyRegistry
    const INSURER_ROLE = await policyRegistry.INSURER_ROLE();
    await policyRegistry.grantRole(INSURER_ROLE, await claimProcessor.getAddress());

    // Fund PayoutManager
    await mockUSDC.approve(await payoutManager.getAddress(), parseUSDC(100000));
    await payoutManager.deposit(parseUSDC(100000));

    // Add hospital role
    await policyRegistry.addHospital(hospital.address);
    await claimProcessor.addHospital(hospital.address);

    // Add auditor role
    await claimProcessor.addAuditor(auditor.address);
  });

  describe("MockUSDC", function () {
    it("Should have correct name and symbol", async function () {
      expect(await mockUSDC.name()).to.equal("Mock USDC");
      expect(await mockUSDC.symbol()).to.equal("USDC");
    });

    it("Should have 6 decimals", async function () {
      expect(await mockUSDC.decimals()).to.equal(6);
    });

    it("Should mint initial supply to deployer", async function () {
      const balance = await mockUSDC.balanceOf(deployer.address);
      expect(balance).to.equal(parseUSDC(1000000) - parseUSDC(100000)); // Minus treasury deposit
    });

    it("Should allow faucet for test tokens", async function () {
      await mockUSDC.connect(patient).faucet();
      const balance = await mockUSDC.balanceOf(patient.address);
      expect(balance).to.equal(parseUSDC(10000));
    });
  });

  describe("PolicyRegistry", function () {
    it("Should register a patient", async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      const patientData = await policyRegistry.getPatient(patient.address);
      expect(patientData.patientId).to.equal("PAT001");
      expect(patientData.name).to.equal("John Doe");
      expect(patientData.isRegistered).to.be.true;
    });

    it("Should not allow duplicate registration", async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      await expect(
        policyRegistry.connect(patient).registerPatient("PAT002", "John Doe 2")
      ).to.be.revertedWith("Already registered");
    });

    it("Should create a policy for registered patient", async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      const coveredProcedures = ["99213", "99214", "90834"];
      await policyRegistry.createPolicy(
        patient.address,
        "POL-001",
        2, // Premium
        parseUSDC(50000),
        parseUSDC(500),
        20, // 20% copay
        365,
        coveredProcedures
      );

      const policy = await policyRegistry.getPolicy(1);
      expect(policy.patient).to.equal(patient.address);
      expect(policy.policyNumber).to.equal("POL-001");
      expect(policy.maxCoverage).to.equal(parseUSDC(50000));
    });

    it("Should check if procedure is covered", async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      const coveredProcedures = ["99213", "99214"];
      await policyRegistry.createPolicy(
        patient.address,
        "POL-001",
        2,
        parseUSDC(50000),
        parseUSDC(500),
        20,
        365,
        coveredProcedures
      );

      expect(await policyRegistry.isProcedureCovered(1, "99213")).to.be.true;
      expect(await policyRegistry.isProcedureCovered(1, "XXXXX")).to.be.false;
    });
  });

  describe("ClaimProcessor", function () {
    beforeEach(async function () {
      // Register patient and create policy
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      const coveredProcedures = ["99213", "99214", "90834"];
      await policyRegistry.createPolicy(
        patient.address,
        "POL-001",
        2,
        parseUSDC(50000),
        parseUSDC(500),
        20,
        365,
        coveredProcedures
      );
    });

    it("Should allow patient to submit a claim", async function () {
      await claimProcessor.connect(patient).submitClaim(
        1, // policyId
        "99213",
        "Annual checkup",
        parseUSDC(250),
        "QmHash123",
        false
      );

      const claim = await claimProcessor.getClaim(1);
      expect(claim.patient).to.equal(patient.address);
      expect(claim.claimAmount).to.equal(parseUSDC(250));
    });

    it("Should allow hospital to submit claim on behalf of patient", async function () {
      await claimProcessor.connect(hospital).submitClaim(
        1,
        "99214",
        "Hospital visit",
        parseUSDC(500),
        "QmHash456",
        false
      );

      const claim = await claimProcessor.getClaim(1);
      expect(claim.hospital).to.equal(hospital.address);
    });

    it("Should prevent duplicate claims on same day", async function () {
      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "First claim",
        parseUSDC(250),
        "QmHash1",
        false
      );

      await expect(
        claimProcessor.connect(patient).submitClaim(
          1,
          "99213",
          "Duplicate claim",
          parseUSDC(250),
          "QmHash2",
          false
        )
      ).to.be.revertedWith("Duplicate claim detected");
    });

    it("Should allow insurer to approve a claim", async function () {
      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "Checkup",
        parseUSDC(1000),
        "QmHash",
        false
      );

      await claimProcessor.approveClaim(1, parseUSDC(800));

      const claim = await claimProcessor.getClaim(1);
      expect(claim.status).to.equal(2); // Approved
      expect(claim.approvedAmount).to.equal(parseUSDC(800));
    });

    it("Should allow insurer to reject a claim", async function () {
      await claimProcessor.connect(patient).submitClaim(
        1,
        "XXXXX", // Not covered
        "Unknown procedure",
        parseUSDC(1000),
        "QmHash",
        false
      );

      await claimProcessor.rejectClaim(
        1,
        4, // ProcedureNotCovered
        "This procedure is not covered under your plan"
      );

      const claim = await claimProcessor.getClaim(1);
      expect(claim.status).to.equal(3); // Rejected
      expect(claim.rejectionReason).to.equal(4);
    });

    it("Should allow patient to dispute a rejected claim", async function () {
      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "Checkup",
        parseUSDC(1000),
        "QmHash",
        false
      );

      await claimProcessor.rejectClaim(1, 7, "Suspected fraud");
      await claimProcessor.connect(patient).disputeClaim(1, "I have proof of treatment");

      const claim = await claimProcessor.getClaim(1);
      expect(claim.status).to.equal(5); // Disputed
    });
  });

  describe("PayoutManager", function () {
    beforeEach(async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      const coveredProcedures = ["99213"];
      await policyRegistry.createPolicy(
        patient.address,
        "POL-001",
        2,
        parseUSDC(50000),
        parseUSDC(0), // No deductible for easier testing
        0, // No copay
        365,
        coveredProcedures
      );
    });

    it("Should have sufficient balance from treasury", async function () {
      const balance = await payoutManager.getBalance();
      expect(balance).to.equal(parseUSDC(100000));
    });

    it("Should process payout for approved claim", async function () {
      // Submit and approve claim
      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "Checkup",
        parseUSDC(1000),
        "QmHash",
        false
      );

      await claimProcessor.approveClaim(1, parseUSDC(1000));
      await claimProcessor.processPayout(1);

      // Check patient received payment
      const patientBalance = await mockUSDC.balanceOf(patient.address);
      expect(patientBalance).to.equal(parseUSDC(1000));

      // Check claim status is Paid
      const claim = await claimProcessor.getClaim(1);
      expect(claim.status).to.equal(4); // Paid
    });

    it("Should track treasury statistics", async function () {
      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "Checkup",
        parseUSDC(500),
        "QmHash",
        false
      );

      await claimProcessor.approveClaim(1, parseUSDC(500));
      await claimProcessor.processPayout(1);

      const stats = await payoutManager.getTreasuryStats();
      expect(stats.totalPaidOut).to.equal(parseUSDC(500));
      expect(stats.payoutCount).to.equal(1);
    });
  });

  describe("Access Control", function () {
    it("Should prevent non-insurer from creating policies", async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      await expect(
        policyRegistry.connect(patient).createPolicy(
          patient.address,
          "POL-001",
          0,
          parseUSDC(10000),
          parseUSDC(500),
          20,
          365,
          ["99213"]
        )
      ).to.be.reverted;
    });

    it("Should prevent non-insurer from approving claims", async function () {
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");
      await policyRegistry.createPolicy(
        patient.address,
        "POL-001",
        0,
        parseUSDC(10000),
        parseUSDC(500),
        20,
        365,
        ["99213"]
      );

      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "Checkup",
        parseUSDC(250),
        "QmHash",
        false
      );

      await expect(
        claimProcessor.connect(patient).approveClaim(1, parseUSDC(200))
      ).to.be.reverted;
    });
  });

  describe("Full Claim Flow", function () {
    it("Should process complete claim lifecycle", async function () {
      // 1. Register patient
      await policyRegistry.connect(patient).registerPatient("PAT001", "John Doe");

      // 2. Create policy
      await policyRegistry.createPolicy(
        patient.address,
        "POL-001",
        2, // Premium
        parseUSDC(50000),
        parseUSDC(100), // 100 USDC deductible
        10, // 10% copay
        365,
        ["99213", "99214"]
      );

      // 3. Patient submits claim
      await claimProcessor.connect(patient).submitClaim(
        1,
        "99213",
        "Annual physical examination",
        parseUSDC(1000),
        "QmHash123",
        false
      );

      // 4. Insurer approves claim
      // Expected: (1000 - 100) * 0.9 = 810 USDC
      await claimProcessor.approveClaim(1, parseUSDC(810));

      // 5. Process payout
      await claimProcessor.processPayout(1);

      // 6. Verify patient received payment
      const patientBalance = await mockUSDC.balanceOf(patient.address);
      expect(patientBalance).to.equal(parseUSDC(810));

      // 7. Verify claim status
      const claim = await claimProcessor.getClaim(1);
      expect(claim.status).to.equal(4); // Paid

      // 8. Verify coverage usage recorded
      const policy = await policyRegistry.getPolicy(1);
      expect(policy.usedCoverage).to.equal(parseUSDC(810));
    });
  });
});
