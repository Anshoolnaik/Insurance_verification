"use client";

import { DashboardLayout } from "@/components/layout";
import { Card, CardHeader, CardTitle, CardContent, Button } from "@/components/ui";
import {
  HelpCircle,
  FileText,
  Shield,
  DollarSign,
  Users,
  Mail,
  ExternalLink,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";

interface FAQItem {
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    question: "How do I submit an insurance claim?",
    answer: "Navigate to your patient dashboard and click 'Submit New Claim'. Select your active policy, choose a procedure code, provide a description, enter the claim amount, and optionally add supporting documents via IPFS. Click submit to send your claim for review.",
  },
  {
    question: "How long does it take for claims to be processed?",
    answer: "Claim processing times vary depending on the insurer. Most claims are reviewed within 24-48 hours. Emergency claims are prioritized for faster processing. You can track your claim status in real-time on the blockchain.",
  },
  {
    question: "What happens if my claim is rejected?",
    answer: "If your claim is rejected, you will see the rejection reason on your claim details. Common reasons include policy not covering the procedure, exceeded coverage limits, or incomplete documentation. You have the option to dispute rejected claims.",
  },
  {
    question: "How do I receive my payout?",
    answer: "Once your claim is approved and processed, the payout is sent directly to your connected wallet in USDC stablecoin. You can view all your received payouts in your transaction history.",
  },
  {
    question: "What is IPFS and how do I upload documents?",
    answer: "IPFS (InterPlanetary File System) is a decentralized storage network. To upload documents, use an IPFS pinning service like Pinata or NFT.Storage to upload your medical documents, then copy the resulting hash (starting with 'Qm') into the document field when submitting your claim.",
  },
  {
    question: "How do I register as a patient?",
    answer: "Connect your wallet and navigate to the Patient Dashboard. If you're not registered, you'll see a 'Register Now' button. Enter your patient ID (from your healthcare provider) and your full name to complete registration.",
  },
  {
    question: "Is my data secure?",
    answer: "Yes! ClaimChain uses blockchain technology to ensure all data is immutable, transparent, and secure. Your personal information is linked to your wallet address, and all transactions are cryptographically signed.",
  },
  {
    question: "What wallets are supported?",
    answer: "ClaimChain supports any Web3 wallet including MetaMask, WalletConnect-compatible wallets, Coinbase Wallet, and more. Simply click 'Connect Wallet' and choose your preferred wallet provider.",
  },
];

function FAQAccordion({ item }: { item: FAQItem }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div className="border border-gray-200 rounded-xl overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between p-4 text-left hover:bg-gray-50 transition-colors"
      >
        <span className="font-medium text-gray-900">{item.question}</span>
        {isOpen ? (
          <ChevronUp className="w-5 h-5 text-gray-400" />
        ) : (
          <ChevronDown className="w-5 h-5 text-gray-400" />
        )}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2 }}
          >
            <div className="px-4 pb-4 text-gray-600">
              {item.answer}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

export default function HelpPage() {
  return (
    <DashboardLayout
      role="patient"
      title="Help & Support"
      subtitle="Get help with using ClaimChain"
    >
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Quick Links */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card variant="bordered" className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer">
            <FileText className="w-8 h-8 text-primary-500 mx-auto mb-2" />
            <p className="font-medium text-gray-900">Submit Claim</p>
            <p className="text-sm text-gray-500">File a new claim</p>
          </Card>
          <Card variant="bordered" className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer">
            <Shield className="w-8 h-8 text-secondary-500 mx-auto mb-2" />
            <p className="font-medium text-gray-900">My Policies</p>
            <p className="text-sm text-gray-500">View coverage</p>
          </Card>
          <Card variant="bordered" className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer">
            <DollarSign className="w-8 h-8 text-success-500 mx-auto mb-2" />
            <p className="font-medium text-gray-900">Payments</p>
            <p className="text-sm text-gray-500">Track payouts</p>
          </Card>
          <Card variant="bordered" className="p-4 text-center hover:shadow-md transition-shadow cursor-pointer">
            <Users className="w-8 h-8 text-info-500 mx-auto mb-2" />
            <p className="font-medium text-gray-900">Account</p>
            <p className="text-sm text-gray-500">Manage profile</p>
          </Card>
        </div>

        {/* FAQ Section */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <HelpCircle className="w-5 h-5" />
              Frequently Asked Questions
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {faqs.map((faq, index) => (
                <FAQAccordion key={index} item={faq} />
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Contact Section */}
        <Card variant="elevated">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Mail className="w-5 h-5" />
              Need More Help?
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-6 bg-gray-50 rounded-xl">
                <h3 className="font-semibold text-gray-900 mb-2">Documentation</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Read our comprehensive documentation to learn more about how
                  ClaimChain works and how to use all features.
                </p>
                <Button variant="outline" size="sm" rightIcon={<ExternalLink className="w-4 h-4" />}>
                  View Docs
                </Button>
              </div>
              <div className="p-6 bg-gray-50 rounded-xl">
                <h3 className="font-semibold text-gray-900 mb-2">Contact Support</h3>
                <p className="text-sm text-gray-600 mb-4">
                  Can't find what you're looking for? Our support team is here to
                  help you with any questions.
                </p>
                <Button variant="outline" size="sm" rightIcon={<Mail className="w-4 h-4" />}>
                  Contact Us
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* About Section */}
        <Card variant="bordered">
          <CardContent className="py-6">
            <div className="text-center">
              <h3 className="font-semibold text-gray-900 mb-2">About ClaimChain</h3>
              <p className="text-sm text-gray-600 max-w-2xl mx-auto">
                ClaimChain is a blockchain-based insurance claims processing platform
                that brings transparency, security, and efficiency to healthcare insurance.
                Built on Ethereum, it ensures all claims are processed fairly and payments
                are made directly to patients and hospitals.
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
