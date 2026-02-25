// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";

/**
 * @title PayoutManager
 * @dev Handles insurance claim payouts in USDC
 * @notice Manages the treasury and processes payments for approved claims
 */
contract PayoutManager is AccessControl, ReentrancyGuard {
    using SafeERC20 for IERC20;

    bytes32 public constant PROCESSOR_ROLE = keccak256("PROCESSOR_ROLE");
    bytes32 public constant TREASURY_ROLE = keccak256("TREASURY_ROLE");

    enum PayoutStatus {
        Pending,
        Completed,
        Failed,
        Refunded
    }

    struct Payout {
        uint256 payoutId;
        uint256 claimId;
        address recipient;
        uint256 amount;
        uint256 timestamp;
        PayoutStatus status;
        string transactionNote;
    }

    struct TreasuryStats {
        uint256 totalDeposited;
        uint256 totalPaidOut;
        uint256 totalRefunded;
        uint256 payoutCount;
    }

    // State variables
    IERC20 public paymentToken; // USDC token
    uint256 private _payoutCounter;

    mapping(uint256 => Payout) public payouts;
    mapping(uint256 => uint256) public claimToPayout; // claimId => payoutId
    mapping(address => uint256[]) public recipientPayouts;
    mapping(address => uint256) public insurerDeposits; // Track deposits per insurer

    TreasuryStats public treasuryStats;

    // Events
    event TreasuryDeposit(address indexed depositor, uint256 amount);
    event TreasuryWithdraw(address indexed recipient, uint256 amount);
    event PayoutProcessed(
        uint256 indexed payoutId,
        uint256 indexed claimId,
        address indexed recipient,
        uint256 amount
    );
    event PayoutFailed(uint256 indexed payoutId, string reason);
    event PayoutRefunded(uint256 indexed payoutId, uint256 amount);
    event PaymentTokenUpdated(address indexed newToken);

    constructor(address _paymentToken) {
        require(_paymentToken != address(0), "Invalid token address");
        paymentToken = IERC20(_paymentToken);

        _grantRole(DEFAULT_ADMIN_ROLE, msg.sender);
        _grantRole(TREASURY_ROLE, msg.sender);
    }

    // ============ Admin Functions ============

    /**
     * @dev Set the claim processor contract
     * @param processor Address of ClaimProcessor contract
     */
    function setProcessor(address processor) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(processor != address(0), "Invalid processor address");
        _grantRole(PROCESSOR_ROLE, processor);
    }

    /**
     * @dev Update payment token (admin only, use with caution)
     * @param newToken Address of new payment token
     */
    function updatePaymentToken(address newToken) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(newToken != address(0), "Invalid token address");
        paymentToken = IERC20(newToken);
        emit PaymentTokenUpdated(newToken);
    }

    /**
     * @dev Add treasury manager
     * @param manager Address of treasury manager
     */
    function addTreasuryManager(address manager) external onlyRole(DEFAULT_ADMIN_ROLE) {
        require(manager != address(0), "Invalid address");
        _grantRole(TREASURY_ROLE, manager);
    }

    // ============ Treasury Functions ============

    /**
     * @dev Deposit funds into the treasury
     * @param amount Amount to deposit
     */
    function deposit(uint256 amount) external nonReentrant {
        require(amount > 0, "Amount must be greater than 0");

        paymentToken.safeTransferFrom(msg.sender, address(this), amount);

        insurerDeposits[msg.sender] += amount;
        treasuryStats.totalDeposited += amount;

        emit TreasuryDeposit(msg.sender, amount);
    }

    /**
     * @dev Withdraw funds from treasury (treasury role only)
     * @param amount Amount to withdraw
     * @param recipient Address to send funds to
     */
    function withdraw(
        uint256 amount,
        address recipient
    ) external onlyRole(TREASURY_ROLE) nonReentrant {
        require(amount > 0, "Amount must be greater than 0");
        require(recipient != address(0), "Invalid recipient");
        require(getBalance() >= amount, "Insufficient treasury balance");

        paymentToken.safeTransfer(recipient, amount);

        emit TreasuryWithdraw(recipient, amount);
    }

    // ============ Payout Functions ============

    /**
     * @dev Process a payout for an approved claim
     * @param claimId ID of the claim
     * @param recipient Address to receive payment
     * @param amount Amount to pay
     */
    function processPayout(
        uint256 claimId,
        address recipient,
        uint256 amount
    ) external onlyRole(PROCESSOR_ROLE) nonReentrant returns (uint256) {
        require(recipient != address(0), "Invalid recipient");
        require(amount > 0, "Amount must be greater than 0");
        require(claimToPayout[claimId] == 0, "Claim already paid");

        // Check treasury balance
        uint256 balance = getBalance();
        require(balance >= amount, "Insufficient treasury balance");

        _payoutCounter++;
        uint256 payoutId = _payoutCounter;

        payouts[payoutId] = Payout({
            payoutId: payoutId,
            claimId: claimId,
            recipient: recipient,
            amount: amount,
            timestamp: block.timestamp,
            status: PayoutStatus.Pending,
            transactionNote: ""
        });

        claimToPayout[claimId] = payoutId;
        recipientPayouts[recipient].push(payoutId);

        // Execute transfer
        bool success = _executeTransfer(recipient, amount);

        if (success) {
            payouts[payoutId].status = PayoutStatus.Completed;
            treasuryStats.totalPaidOut += amount;
            treasuryStats.payoutCount++;

            emit PayoutProcessed(payoutId, claimId, recipient, amount);
        } else {
            payouts[payoutId].status = PayoutStatus.Failed;
            payouts[payoutId].transactionNote = "Transfer failed";

            emit PayoutFailed(payoutId, "Transfer failed");
        }

        return payoutId;
    }

    /**
     * @dev Internal function to execute token transfer
     */
    function _executeTransfer(address recipient, uint256 amount) internal returns (bool) {
        try paymentToken.transfer(recipient, amount) returns (bool result) {
            return result;
        } catch {
            return false;
        }
    }

    /**
     * @dev Retry a failed payout
     * @param payoutId ID of the payout to retry
     */
    function retryPayout(uint256 payoutId) external onlyRole(PROCESSOR_ROLE) nonReentrant {
        Payout storage payout = payouts[payoutId];
        require(payout.payoutId != 0, "Payout not found");
        require(payout.status == PayoutStatus.Failed, "Payout not failed");
        require(getBalance() >= payout.amount, "Insufficient treasury balance");

        bool success = _executeTransfer(payout.recipient, payout.amount);

        if (success) {
            payout.status = PayoutStatus.Completed;
            payout.transactionNote = "Retry successful";
            treasuryStats.totalPaidOut += payout.amount;
            treasuryStats.payoutCount++;

            emit PayoutProcessed(payoutId, payout.claimId, payout.recipient, payout.amount);
        } else {
            payout.transactionNote = "Retry failed";
            emit PayoutFailed(payoutId, "Retry failed");
        }
    }

    /**
     * @dev Refund a completed payout (for disputes/corrections)
     * @param payoutId ID of the payout to refund
     */
    function refundPayout(uint256 payoutId) external onlyRole(TREASURY_ROLE) nonReentrant {
        Payout storage payout = payouts[payoutId];
        require(payout.payoutId != 0, "Payout not found");
        require(payout.status == PayoutStatus.Completed, "Payout not completed");

        // Recipient must have approved and transferred back
        // This is a record-keeping function
        payout.status = PayoutStatus.Refunded;
        payout.transactionNote = "Refunded";
        treasuryStats.totalRefunded += payout.amount;

        emit PayoutRefunded(payoutId, payout.amount);
    }

    // ============ View Functions ============

    /**
     * @dev Get current treasury balance
     */
    function getBalance() public view returns (uint256) {
        return paymentToken.balanceOf(address(this));
    }

    /**
     * @dev Get payout details
     * @param payoutId ID of the payout
     */
    function getPayout(uint256 payoutId) external view returns (Payout memory) {
        require(payouts[payoutId].payoutId != 0, "Payout not found");
        return payouts[payoutId];
    }

    /**
     * @dev Get payout ID for a claim
     * @param claimId ID of the claim
     */
    function getPayoutForClaim(uint256 claimId) external view returns (uint256) {
        return claimToPayout[claimId];
    }

    /**
     * @dev Get all payouts for a recipient
     * @param recipient Address of the recipient
     */
    function getRecipientPayouts(address recipient) external view returns (uint256[] memory) {
        return recipientPayouts[recipient];
    }

    /**
     * @dev Get treasury statistics
     */
    function getTreasuryStats() external view returns (TreasuryStats memory) {
        return treasuryStats;
    }

    /**
     * @dev Get total payout count
     */
    function getTotalPayouts() external view returns (uint256) {
        return _payoutCounter;
    }

    /**
     * @dev Get deposit amount for an insurer
     * @param insurer Address of the insurer
     */
    function getInsurerDeposit(address insurer) external view returns (uint256) {
        return insurerDeposits[insurer];
    }

    /**
     * @dev Check if treasury has sufficient funds for a payout
     * @param amount Amount to check
     */
    function hasSufficientFunds(uint256 amount) external view returns (bool) {
        return getBalance() >= amount;
    }
}
