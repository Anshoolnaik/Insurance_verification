// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/**
 * @title PolicyRegistry
 * @dev Manages insurance policies for ClaimChain
 * @notice Stores policy details, coverage limits, and patient-policy mappings
 */
contract PolicyRegistry is AccessControl, ReentrancyGuard {
    bytes32 public constant INSURER_ROLE = keccak256("INSURER_ROLE");
    bytes32 public constant HOSPITAL_ROLE = keccak256("HOSPITAL_ROLE");

    enum PolicyStatus {
        Inactive,
        Active,
        Expired,
        Cancelled
    }

    enum CoverageType {
        Basic,
        Standard,
        Premium,
        Comprehensive
    }

    struct Policy {
        uint256 policyId;
        address patient;
        address insurer;
        string policyNumber; // External policy reference
        CoverageType coverageType;
        uint256 maxCoverage; // Maximum coverage amount in USDC (6 decimals)
        uint256 usedCoverage; // Amount already claimed
        uint256 deductible; // Deductible amount
        uint256 copayPercentage; // Copay percentage (0-100)
        uint256 startDate;
        uint256 endDate;
        PolicyStatus status;
        string[] coveredProcedures; // List of covered procedure codes
    }

    struct Patient {
        address walletAddress;
        string patientId; // External patient ID
        string name; // Encrypted or hashed in production
        bool isRegistered;
        uint256[] policyIds;
    }

    // State variables
    uint256 private _policyCounter;
    mapping(uint256 => Policy) public policies;
    mapping(address => Patient) public patients;
    mapping(string => address) public patientIdToAddress;
    mapping(address => uint256[]) public insurerPolicies;

    // Events
    event PatientRegistered(address indexed patient, string patientId);
    event PolicyCreated(
        uint256 indexed policyId,
        address indexed patient,
        address indexed insurer,
        string policyNumber
    );
    event PolicyStatusUpdated(uint256 indexed policyId, PolicyStatus newStatus);
    event CoverageUsed(uint256 indexed policyId, uint256 amount, uint256 remaining);
    event InsurerAdded(address indexed insurer);
    event HospitalAdded(address indexed hospital);

    constructor() {
        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(INSURER_ROLE, msg.sender);
    }

    // ============ Admin Functions ============

    /**
     * @dev Add a new insurer
     * @param insurer Address of the insurer
     */
    function addInsurer(address insurer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(insurer != address(0), "Invalid address");
        _grantRole(INSURER_ROLE, insurer);
        emit InsurerAdded(insurer);
    }

    /**
     * @dev Add a new hospital
     * @param hospital Address of the hospital
     */
    function addHospital(address hospital) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(hospital != address(0), "Invalid address");
        _grantRole(HOSPITAL_ROLE, hospital);
        emit HospitalAdded(hospital);
    }

    // ============ Patient Functions ============

    /**
     * @dev Register a new patient
     * @param patientId External patient identifier
     * @param name Patient name (should be encrypted in production)
     */
    function registerPatient(string memory patientId, string memory name) external {
        require(!patients[msg.sender].isRegistered, "Already registered");
        require(bytes(patientId).length > 0, "Invalid patient ID");
        require(patientIdToAddress[patientId] == address(0), "Patient ID exists");

        patients[msg.sender] = Patient({
            walletAddress: msg.sender,
            patientId: patientId,
            name: name,
            isRegistered: true,
            policyIds: new uint256[](0)
        });

        patientIdToAddress[patientId] = msg.sender;
        emit PatientRegistered(msg.sender, patientId);
    }

    // ============ Policy Functions ============

    /**
     * @dev Create a new insurance policy
     * @param patient Address of the patient
     * @param policyNumber External policy reference number
     * @param coverageType Type of coverage
     * @param maxCoverage Maximum coverage amount
     * @param deductible Deductible amount
     * @param copayPercentage Copay percentage
     * @param durationDays Policy duration in days
     * @param coveredProcedures Array of covered procedure codes
     */
    function createPolicy(
        address patient,
        string memory policyNumber,
        CoverageType coverageType,
        uint256 maxCoverage,
        uint256 deductible,
        uint256 copayPercentage,
        uint256 durationDays,
        string[] memory coveredProcedures
    ) external onlyRole(INSURER_ROLE) nonReentrant returns (uint256) {
        require(patients[patient].isRegistered, "Patient not registered");
        require(maxCoverage > 0, "Invalid coverage amount");
        require(copayPercentage <= 100, "Invalid copay percentage");
        require(durationDays > 0, "Invalid duration");

        _policyCounter++;
        uint256 policyId = _policyCounter;

        policies[policyId] = Policy({
            policyId: policyId,
            patient: patient,
            insurer: msg.sender,
            policyNumber: policyNumber,
            coverageType: coverageType,
            maxCoverage: maxCoverage,
            usedCoverage: 0,
            deductible: deductible,
            copayPercentage: copayPercentage,
            startDate: block.timestamp,
            endDate: block.timestamp + (durationDays * 1 days),
            status: PolicyStatus.Active,
            coveredProcedures: coveredProcedures
        });

        patients[patient].policyIds.push(policyId);
        insurerPolicies[msg.sender].push(policyId);

        emit PolicyCreated(policyId, patient, msg.sender, policyNumber);
        return policyId;
    }

    /**
     * @dev Update policy status
     * @param policyId ID of the policy
     * @param newStatus New status
     */
    function updatePolicyStatus(
        uint256 policyId,
        PolicyStatus newStatus
    ) external onlyRole(INSURER_ROLE) {
        require(policies[policyId].policyId != 0, "Policy not found");
        require(
            policies[policyId].insurer == msg.sender ||
            hasRole(DEFAULT_ADMIN_ROLE, msg.sender),
            "Not authorized"
        );

        policies[policyId].status = newStatus;
        emit PolicyStatusUpdated(policyId, newStatus);
    }

    /**
     * @dev Record coverage usage (called by ClaimProcessor)
     * @param policyId ID of the policy
     * @param amount Amount used
     */
    function recordCoverageUsage(
        uint256 policyId,
        uint256 amount
    ) external onlyRole(INSURER_ROLE) {
        Policy storage policy = policies[policyId];
        require(policy.policyId != 0, "Policy not found");
        require(policy.usedCoverage + amount <= policy.maxCoverage, "Exceeds coverage");

        policy.usedCoverage += amount;
        emit CoverageUsed(policyId, amount, policy.maxCoverage - policy.usedCoverage);
    }

    // ============ View Functions ============

    /**
     * @dev Get policy details
     * @param policyId ID of the policy
     */
    function getPolicy(uint256 policyId) external view returns (Policy memory) {
        require(policies[policyId].policyId != 0, "Policy not found");
        return policies[policyId];
    }

    /**
     * @dev Get patient details
     * @param patientAddress Address of the patient
     */
    function getPatient(address patientAddress) external view returns (Patient memory) {
        require(patients[patientAddress].isRegistered, "Patient not found");
        return patients[patientAddress];
    }

    /**
     * @dev Get all policy IDs for a patient
     * @param patientAddress Address of the patient
     */
    function getPatientPolicies(address patientAddress) external view returns (uint256[] memory) {
        return patients[patientAddress].policyIds;
    }

    /**
     * @dev Get all policy IDs for an insurer
     * @param insurer Address of the insurer
     */
    function getInsurerPolicies(address insurer) external view returns (uint256[] memory) {
        return insurerPolicies[insurer];
    }

    /**
     * @dev Check if a procedure is covered by a policy
     * @param policyId ID of the policy
     * @param procedureCode Procedure code to check
     */
    function isProcedureCovered(
        uint256 policyId,
        string memory procedureCode
    ) external view returns (bool) {
        Policy memory policy = policies[policyId];
        for (uint256 i = 0; i < policy.coveredProcedures.length; i++) {
            if (keccak256(bytes(policy.coveredProcedures[i])) == keccak256(bytes(procedureCode))) {
                return true;
            }
        }
        return false;
    }

    /**
     * @dev Check if a policy is currently valid
     * @param policyId ID of the policy
     */
    function isPolicyValid(uint256 policyId) external view returns (bool) {
        Policy memory policy = policies[policyId];
        return policy.status == PolicyStatus.Active &&
               block.timestamp >= policy.startDate &&
               block.timestamp <= policy.endDate &&
               policy.usedCoverage < policy.maxCoverage;
    }

    /**
     * @dev Get remaining coverage for a policy
     * @param policyId ID of the policy
     */
    function getRemainingCoverage(uint256 policyId) external view returns (uint256) {
        Policy memory policy = policies[policyId];
        return policy.maxCoverage - policy.usedCoverage;
    }

    /**
     * @dev Get total policy count
     */
    function getTotalPolicies() external view returns (uint256) {
        return _policyCounter;
    }

    /**
     * @dev Check if address is registered patient
     */
    function isPatientRegistered(address patient) external view returns (bool) {
        return patients[patient].isRegistered;
    }
}
