"use client";

import { useConnect } from "wagmi";
import { Modal, Button } from "@/components/ui";
import { addPolygonAmoyToMetaMask } from "@/lib/wagmi";
import { Wallet, ExternalLink, AlertCircle } from "lucide-react";
import Image from "next/image";
import { useState } from "react";

interface ConnectWalletModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ConnectWalletModal({ isOpen, onClose }: ConnectWalletModalProps) {
  const { connectors, connect, isPending, error } = useConnect();
  const [addingNetwork, setAddingNetwork] = useState(false);

  const handleAddNetwork = async () => {
    setAddingNetwork(true);
    await addPolygonAmoyToMetaMask();
    setAddingNetwork(false);
  };

  const handleConnect = (connector: (typeof connectors)[0]) => {
    connect({ connector }, { onSuccess: () => onClose() });
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Connect Wallet"
      description="Connect your wallet to access ClaimChain"
      size="sm"
    >
      <div className="space-y-4">
        {/* Wallet Options */}
        <div className="space-y-2">
          {connectors.map((connector) => (
            <button
              key={connector.uid}
              onClick={() => handleConnect(connector)}
              disabled={isPending}
              className="w-full flex items-center gap-4 p-4 rounded-xl border border-gray-200 hover:border-primary-300 hover:bg-primary-50/50 transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
                {connector.name === "MetaMask" ? (
                  <Image
                    src="/metamask.svg"
                    alt="MetaMask"
                    width={24}
                    height={24}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : connector.name === "WalletConnect" ? (
                  <Image
                    src="/walletconnect.svg"
                    alt="WalletConnect"
                    width={24}
                    height={24}
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = 'none';
                    }}
                  />
                ) : (
                  <Wallet className="w-6 h-6 text-gray-600" />
                )}
              </div>
              <div className="flex-1 text-left">
                <p className="font-medium text-gray-900">{connector.name}</p>
                <p className="text-sm text-gray-500">
                  {connector.name === "MetaMask"
                    ? "Connect using browser extension"
                    : connector.name === "WalletConnect"
                    ? "Scan with mobile wallet"
                    : "Connect wallet"}
                </p>
              </div>
              {isPending && (
                <div className="w-5 h-5 border-2 border-primary-500 border-t-transparent rounded-full animate-spin" />
              )}
            </button>
          ))}
        </div>

        {/* Error Message */}
        {error && (
          <div className="flex items-start gap-3 p-3 bg-error-50 rounded-xl">
            <AlertCircle className="w-5 h-5 text-error-500 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-error-600">{error.message}</p>
          </div>
        )}

        {/* Add Network Button */}
        <div className="pt-4 border-t border-gray-100">
          <Button
            variant="outline"
            size="sm"
            onClick={handleAddNetwork}
            isLoading={addingNetwork}
            className="w-full"
            rightIcon={<ExternalLink className="w-4 h-4" />}
          >
            Add Polygon Amoy to MetaMask
          </Button>
        </div>

        {/* Info */}
        <p className="text-xs text-gray-500 text-center">
          By connecting, you agree to the Terms of Service and Privacy Policy
        </p>
      </div>
    </Modal>
  );
}
