// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./PolicyRegistry.sol";
import "./PayoutManager.sol";

/**
 * @title ClaimProcessor
 * @dev Handles insurance claim submission, verification, and processing
 * @notice Core contract for automated claim processing in ClaimChain
 */
contract ClaimProcessor is AccessControl, ReentrancyGuard {
    bytes32 public constant INSURER_ROLE = keccak256("INSURER_ROLE");
    bytes32 public constant HOSPITAL_ROLE = keccak256("HOSPITAL_ROLE");
    bytes32 public constant AUDITOR_ROLE = keccak256("AUDITOR_ROLE");

    enum ClaimStatus {
        Submitted,
        UnderReview,
        Approved,
        Rejected,
        Paid,
        Disputed,
        Resolved
    }

    enum RejectionReason {
        None,
        PolicyInactive,
        PolicyExpired,
        CoverageLimitExceeded,
        ProcedureNotCovered,
        DuplicateClaim,
        InvalidDocumentation,
        FraudSuspected,
        DeductibleNotMet,
        Other
    }

    struct Claim {
        uint256 claimId;
        uint256 policyId;
        address patient;
        address hospital;
        string procedureCode;
        string description;
        uint256 claimAmount; // Total claim amount
        uint256 approvedAmount; // Amount approved after deductible/copay
        uint256 submissionDate;
        uint256 processedDate;
        ClaimStatus status;
        RejectionReason rejectionReason;
        string rejectionNote;
        string documentHash; // IPFS hash of supporting documents
        bool isEmergency;
    }

    struct ClaimStats {
        uint256 totalClaims;
        uint256 approvedClaims;
        uint256 rejectedClaims;
        uint256 pendingClaims;
        uint256 totalAmountClaimed;
        uint256 totalAmountPaid;
    }

    // Contract references
    PolicyRegistry public policyRegistry;
    PayoutManager public payoutManager;

    // State variables
    uint256 private _claimCounter;
    mapping(uint256 => Claim) public claims;
    mapping(address => uint256[]) public patientClaims;
    mapping(address => uint256[]) public hospitalClaims;
    mapping(uint256 => uint256[]) public policyClaims; // policyId => claimIds
    mapping(bytes32 => bool) public processedClaimHashes; // Prevent duplicates

    ClaimStats public stats;

    // Events
    event ClaimSubmitted(
        uint256 indexed claimId,
        uint256 indexed policyId,
        address indexed patient,
        address hospital,
        uint256 amount
    );
    event ClaimStatusUpdated(
        uint256 indexed claimId,
        ClaimStatus oldStatus,
        ClaimStatus newStatus
    );
    event ClaimApproved(
        uint256 indexed claimId,
        uint256 approvedAmount
    );
    event ClaimRejected(
        uint256 indexed claimId,
        RejectionReason reason,
        string note
    );
    event ClaimPaid(
        uint256 indexed claimId,
        uint256 amount,
        address recipient
    );
    event ClaimDisputed(
        uint256 indexed claimId,
        address disputer,
        string reason
    );

    constructor(address _policyRegistry) {
        require(_policyRegistry != address(0), "Invalid policy registry");
        policyRegistry = PolicyRegistry(_policyRegistry);

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(INSURER_ROLE, msg.sender);
    }

    /**
     * @dev Set the PayoutManager contract address
     * @param _payoutManager Address of PayoutManager contract
     */
    function setPayoutManager(address _payoutManager) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(_payoutManager != address(0), "Invalid payout manager");
        payoutManager = PayoutManager(_payoutManager);
    }

    // ============ Role Management ============

    function addHospital(address hospital) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(hospital != address(0), "Invalid address");
        _grantRole(HOSPITAL_ROLE, hospital);
    }

    function addInsurer(address insurer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(insurer != address(0), "Invalid address");
        _grantRole(INSURER_ROLE, insurer);
    }

    function addAuditor(address auditor) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(auditor != address(0), "Invalid address");
        _grantRole(AUDITOR_ROLE, auditor);
    }

    // ============ Claim Submission ============

    /**
     * @dev Submit a new insurance claim
     * @param policyId ID of the insurance policy
     * @param procedureCode Medical procedure code (ICD-10/CPT)
     * @param description Description of the treatment
     * @param claimAmount Total amount being claimed
     * @param documentHash IPFS hash of supporting documents
     * @param isEmergency Whether this is an emergency claim
     */
    function submitClaim(
        uint256 policyId,
        string memory procedureCode,
        string memory description,
        uint256 claimAmount,
        string memory documentHash,
        bool isEmergency
    ) external nonReentrant returns (uint256) {
        // Verify caller is patient or authorized hospital
        PolicyRegistry.Policy memory policy = policyRegistry.getPolicy(policyId);
        require(
            msg.sender == policy.patient || hasRole(HOSPITAL_ROLE, msg.sender),
            "Not authorized"
        );

        // Check for duplicate claims
        bytes32 claimHash = keccak256(abi.encodePacked(
            policyId,
            procedureCode,
            claimAmount,
            block.timestamp / 1 days // Same day duplicate check
        ));
        require(!processedClaimHashes[claimHash], "Duplicate claim detected");
        processedClaimHashes[claimHash] = true;

        _claimCounter++;
        uint256 claimId = _claimCounter;

        address hospital = hasRole(HOSPITAL_ROLE, msg.sender) ? msg.sender : address(0);

        claims[claimId] = Claim({
            claimId: claimId,
            policyId: policyId,
            patient: policy.patient,
            hospital: hospital,
            procedureCode: procedureCode,
            description: description,
            claimAmount: claimAmount,
            approvedAmount: 0,
            submissionDate: block.timestamp,
            processedDate: 0,
            status: ClaimStatus.Submitted,
            rejectionReason: RejectionReason.None,
            rejectionNote: "",
            documentHash: documentHash,
            isEmergency: isEmergency
        });

        patientClaims[policy.patient].push(claimId);
        if (hospital != address(0)) {
            hospitalClaims[hospital].push(claimId);
        }
        policyClaims[policyId].push(claimId);

        stats.totalClaims++;
        stats.pendingClaims++;
        stats.totalAmountClaimed += claimAmount;

        emit ClaimSubmitted(claimId, policyId, policy.patient, hospital, claimAmount);

        // Auto-process if conditions are met
        if (_canAutoProcess(claimId)) {
            _autoProcessClaim(claimId);
        }

        return claimId;
    }

    // ============ Claim Processing ============

    /**
     * @dev Check if a claim can be auto-processed
     */
    function _canAutoProcess(uint256 claimId) internal view returns (bool) {
        Claim memory claim = claims[claimId];
        PolicyRegistry.Policy memory policy = policyRegistry.getPolicy(claim.policyId);

        // Auto-process if:
        // 1. Policy is valid
        // 2. Procedure is covered
        // 3. Amount is within remaining coverage
        // 4. Not flagged for manual review

        if (!policyRegistry.isPolicyValid(claim.policyId)) return false;
        if (!policyRegistry.isProcedureCovered(claim.policyId, claim.procedureCode)) return false;

        uint256 remainingCoverage = policyRegistry.getRemainingCoverage(claim.policyId);
        uint256 effectiveAmount = _calculateEffectiveAmount(claim.claimAmount, policy);
        if (effectiveAmount > remainingCoverage) return false;

        // Don't auto-process large claims (over 50% of max coverage)
        if (claim.claimAmount > policy.maxCoverage / 2) return false;

        return true;
    }

    /**
     * @dev Calculate effective payout amount after deductible and copay
     */
    function _calculateEffectiveAmount(
        uint256 claimAmount,
        PolicyRegistry.Policy memory policy
    ) internal pure returns (uint256) {
        uint256 afterDeductible = claimAmount > policy.deductible
            ? claimAmount - policy.deductible
            : 0;

        // Apply copay (insurer pays 100% - copay%)
        uint256 insurerShare = (afterDeductible * (100 - policy.copayPercentage)) / 100;

        return insurerShare;
    }

    /**
     * @dev Auto-process a claim
     */
    function _autoProcessClaim(uint256 claimId) internal {
        Claim storage claim = claims[claimId];
        PolicyRegistry.Policy memory policy = policyRegistry.getPolicy(claim.policyId);

        uint256 approvedAmount = _calculateEffectiveAmount(claim.claimAmount, policy);

        claim.status = ClaimStatus.Approved;
        claim.approvedAmount = approvedAmount;
        claim.processedDate = block.timestamp;

        stats.approvedClaims++;
        stats.pendingClaims--;

        emit ClaimStatusUpdated(claimId, ClaimStatus.Submitted, ClaimStatus.Approved);
        emit ClaimApproved(claimId, approvedAmount);
    }

    /**
     * @dev Manually approve a claim (insurer only)
     * @param claimId ID of the claim
     * @param approvedAmount Amount to approve
     */
    function approveClaim(
        uint256 claimId,
        uint256 approvedAmount
    ) external onlyRole(INSURER_ROLE) nonReentrant {
        Claim storage claim = claims[claimId];
        require(claim.claimId != 0, "Claim not found");
        require(
            claim.status == ClaimStatus.Submitted ||
            claim.status == ClaimStatus.UnderReview ||
            claim.status == ClaimStatus.Disputed,
            "Invalid claim status"
        );
        require(approvedAmount <= claim.claimAmount, "Amount exceeds claim");

        ClaimStatus oldStatus = claim.status;
        claim.status = ClaimStatus.Approved;
        claim.approvedAmount = approvedAmount;
        claim.processedDate = block.timestamp;

        if (oldStatus == ClaimStatus.Submitted || oldStatus == ClaimStatus.UnderReview) {
            stats.approvedClaims++;
            stats.pendingClaims--;
        }

        emit ClaimStatusUpdated(claimId, oldStatus, ClaimStatus.Approved);
        emit ClaimApproved(claimId, approvedAmount);
    }

    /**
     * @dev Reject a claim (insurer only)
     * @param claimId ID of the claim
     * @param reason Rejection reason
     * @param note Additional note
     */
    function rejectClaim(
        uint256 claimId,
        RejectionReason reason,
        string memory note
    ) external onlyRole(INSURER_ROLE) nonReentrant {
        Claim storage claim = claims[claimId];
        require(claim.claimId != 0, "Claim not found");
        require(
            claim.status == ClaimStatus.Submitted ||
            claim.status == ClaimStatus.UnderReview,
            "Invalid claim status"
        );

        ClaimStatus oldStatus = claim.status;
        claim.status = ClaimStatus.Rejected;
        claim.rejectionReason = reason;
        claim.rejectionNote = note;
        claim.processedDate = block.timestamp;

        stats.rejectedClaims++;
        stats.pendingClaims--;

        emit ClaimStatusUpdated(claimId, oldStatus, ClaimStatus.Rejected);
        emit ClaimRejected(claimId, reason, note);
    }

    /**
     * @dev Mark claim as under review
     * @param claimId ID of the claim
     */
    function markUnderReview(uint256 claimId) external onlyRole(INSURER_ROLE) {
        Claim storage claim = claims[claimId];
        require(claim.claimId != 0, "Claim not found");
        require(claim.status == ClaimStatus.Submitted, "Invalid claim status");

        ClaimStatus oldStatus = claim.status;
        claim.status = ClaimStatus.UnderReview;

        emit ClaimStatusUpdated(claimId, oldStatus, ClaimStatus.UnderReview);
    }

    /**
     * @dev Process payout for approved claim
     * @param claimId ID of the claim
     */
    function processPayout(uint256 claimId) external onlyRole(INSURER_ROLE) nonReentrant {
        Claim storage claim = claims[claimId];
        require(claim.claimId != 0, "Claim not found");
        require(claim.status == ClaimStatus.Approved, "Claim not approved");
        require(address(payoutManager) != address(0), "Payout manager not set");

        // Record coverage usage
        policyRegistry.recordCoverageUsage(claim.policyId, claim.approvedAmount);

        // Process payout
        address recipient = claim.hospital != address(0) ? claim.hospital : claim.patient;
        payoutManager.processPayout(claimId, recipient, claim.approvedAmount);

        claim.status = ClaimStatus.Paid;
        stats.totalAmountPaid += claim.approvedAmount;

        emit ClaimStatusUpdated(claimId, ClaimStatus.Approved, ClaimStatus.Paid);
        emit ClaimPaid(claimId, claim.approvedAmount, recipient);
    }

    // ============ Dispute Functions ============

    /**
     * @dev Dispute a rejected claim
     * @param claimId ID of the claim
     * @param reason Reason for dispute
     */
    function disputeClaim(
        uint256 claimId,
        string memory reason
    ) external {
        Claim storage claim = claims[claimId];
        require(claim.claimId != 0, "Claim not found");
        require(claim.patient == msg.sender, "Not authorized");
        require(claim.status == ClaimStatus.Rejected, "Can only dispute rejected claims");

        claim.status = ClaimStatus.Disputed;
        stats.pendingClaims++;
        stats.rejectedClaims--;

        emit ClaimStatusUpdated(claimId, ClaimStatus.Rejected, ClaimStatus.Disputed);
        emit ClaimDisputed(claimId, msg.sender, reason);
    }

    /**
     * @dev Resolve a disputed claim
     * @param claimId ID of the claim
     * @param approve Whether to approve the dispute
     * @param approvedAmount Amount to approve if dispute is accepted
     */
    function resolveDispute(
        uint256 claimId,
        bool approve,
        uint256 approvedAmount
    ) external onlyRole(INSURER_ROLE) nonReentrant {
        Claim storage claim = claims[claimId];
        require(claim.claimId != 0, "Claim not found");
        require(claim.status == ClaimStatus.Disputed, "Claim not disputed");

        if (approve) {
            claim.status = ClaimStatus.Approved;
            claim.approvedAmount = approvedAmount;
            stats.approvedClaims++;
            emit ClaimApproved(claimId, approvedAmount);
        } else {
            claim.status = ClaimStatus.Resolved;
            stats.rejectedClaims++;
        }

        stats.pendingClaims--;
        claim.processedDate = block.timestamp;

        emit ClaimStatusUpdated(claimId, ClaimStatus.Disputed, claim.status);
    }

    // ============ View Functions ============

    /**
     * @dev Get claim details
     * @param claimId ID of the claim
     */
    function getClaim(uint256 claimId) external view returns (Claim memory) {
        require(claims[claimId].claimId != 0, "Claim not found");
        return claims[claimId];
    }

    /**
     * @dev Get all claims for a patient
     * @param patient Address of the patient
     */
    function getPatientClaims(address patient) external view returns (uint256[] memory) {
        return patientClaims[patient];
    }

    /**
     * @dev Get all claims for a hospital
     * @param hospital Address of the hospital
     */
    function getHospitalClaims(address hospital) external view returns (uint256[] memory) {
        return hospitalClaims[hospital];
    }

    /**
     * @dev Get all claims for a policy
     * @param policyId ID of the policy
     */
    function getPolicyClaims(uint256 policyId) external view returns (uint256[] memory) {
        return policyClaims[policyId];
    }

    /**
     * @dev Get total claim count
     */
    function getTotalClaims() external view returns (uint256) {
        return _claimCounter;
    }

    /**
     * @dev Get claim statistics
     */
    function getStats() external view returns (ClaimStats memory) {
        return stats;
    }

    /**
     * @dev Verify a claim's document hash
     * @param claimId ID of the claim
     * @param documentHash Hash to verify
     */
    function verifyDocument(
        uint256 claimId,
        string memory documentHash
    ) external view returns (bool) {
        return keccak256(bytes(claims[claimId].documentHash)) == keccak256(bytes(documentHash));
    }
}
