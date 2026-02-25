"use client";

import Link from "next/link";
import { Button } from "@/components/ui";
import { useAccount } from "wagmi";
import { useState } from "react";
import { ConnectWalletModal } from "@/components/layout";
import {
  Shield,
  FileText,
  Building2,
  Eye,
  Wallet,
  ArrowRight,
  CheckCircle,
  Zap,
  Lock,
  Globe,
} from "lucide-react";
import { motion } from "framer-motion";

const roles = [
  {
    id: "patient",
    title: "Patient",
    description: "View policies, submit claims, and track payouts",
    icon: Shield,
    color: "bg-primary-500",
    href: "/patient",
  },
  {
    id: "hospital",
    title: "Hospital",
    description: "Submit claims on behalf of patients",
    icon: Building2,
    color: "bg-secondary-500",
    href: "/hospital",
  },
  {
    id: "insurer",
    title: "Insurer",
    description: "Manage policies, review and process claims",
    icon: FileText,
    color: "bg-primary-600",
    href: "/insurer",
  },
  {
    id: "auditor",
    title: "Auditor",
    description: "Read-only access to all claims and analytics",
    icon: Eye,
    color: "bg-gray-700",
    href: "/auditor",
  },
];

const features = [
  {
    icon: Zap,
    title: "Instant Processing",
    description: "Claims are automatically verified and processed using smart contracts",
  },
  {
    icon: Lock,
    title: "Secure & Transparent",
    description: "All transactions are recorded on the blockchain for full transparency",
  },
  {
    icon: CheckCircle,
    title: "Fraud Prevention",
    description: "Duplicate and fraudulent claims are automatically detected",
  },
  {
    icon: Globe,
    title: "Decentralized",
    description: "No single point of failure, powered by Polygon network",
  },
];

export default function HomePage() {
  const { isConnected } = useAccount();
  const [showConnectModal, setShowConnectModal] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-primary-50 via-white to-secondary-50">
      {/* Hero Section */}
      <header className="relative overflow-hidden">
        {/* Background decoration */}
        <div className="absolute inset-0 overflow-hidden">
          <div className="absolute -top-40 -right-40 w-80 h-80 bg-primary-200 rounded-full opacity-20 blur-3xl" />
          <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-secondary-200 rounded-full opacity-20 blur-3xl" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12 pb-20">
          {/* Nav */}
          <nav className="flex items-center justify-between mb-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-primary-500 flex items-center justify-center">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-gray-900">ClaimChain</span>
            </div>

            {isConnected ? (
              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-success-50 text-success-600">
                <div className="w-2 h-2 rounded-full bg-success-500 animate-pulse" />
                <span className="text-sm font-medium">Wallet Connected</span>
              </div>
            ) : (
              <Button
                onClick={() => setShowConnectModal(true)}
                leftIcon={<Wallet className="w-4 h-4" />}
              >
                Connect Wallet
              </Button>
            )}
          </nav>

          {/* Hero Content */}
          <div className="text-center max-w-3xl mx-auto">
            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold text-gray-900 mb-6"
            >
              Automated Health Insurance{" "}
              <span className="text-gradient">Claims on Blockchain</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 }}
              className="text-lg sm:text-xl text-gray-600 mb-10"
            >
              Submit, verify, and process insurance claims instantly using smart contracts.
              Transparent, secure, and fraud-resistant.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="flex flex-wrap justify-center gap-4"
            >
              <Button size="lg" rightIcon={<ArrowRight className="w-5 h-5" />}>
                Get Started
              </Button>
              <Button variant="outline" size="lg">
                View Demo
              </Button>
            </motion.div>
          </div>
        </div>
      </header>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Why Choose ClaimChain?
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Built on blockchain technology to revolutionize health insurance claims
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-gray-50 rounded-2xl p-6 hover:shadow-lg transition-shadow"
              >
                <div className="w-12 h-12 rounded-xl bg-primary-100 flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary-500" />
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Portals Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Access Your Portal
            </h2>
            <p className="text-lg text-gray-600">
              Select your role to access the appropriate dashboard
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {roles.map((role, index) => (
              <motion.div
                key={role.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
              >
                <Link href={role.href}>
                  <div className="bg-white rounded-2xl p-6 shadow-card hover:shadow-card-hover transition-all duration-300 h-full group cursor-pointer">
                    <div
                      className={`w-14 h-14 rounded-xl ${role.color} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
                    >
                      <role.icon className="w-7 h-7 text-white" />
                    </div>
                    <h3 className="text-xl font-semibold text-gray-900 mb-2">
                      {role.title}
                    </h3>
                    <p className="text-gray-600 mb-4">{role.description}</p>
                    <div className="flex items-center text-primary-500 font-medium">
                      Enter Portal
                      <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                </Link>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary-500 flex items-center justify-center">
                <Shield className="w-5 h-5 text-white" />
              </div>
              <span className="font-bold">ClaimChain</span>
            </div>

            <p className="text-gray-400 text-sm">
              Built on Polygon Network. Powered by Blockchain Technology.
            </p>

            <div className="flex items-center gap-4">
              <a
                href="https://amoy.polygonscan.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gray-400 hover:text-white transition-colors text-sm"
              >
                View on PolygonScan
              </a>
            </div>
          </div>
        </div>
      </footer>

      {/* Connect Wallet Modal */}
      <ConnectWalletModal
        isOpen={showConnectModal}
        onClose={() => setShowConnectModal(false)}
      />
    </div>
  );
}
