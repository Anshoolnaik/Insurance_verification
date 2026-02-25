import { http, createConfig } from "wagmi";
import { polygonAmoy, localhost } from "wagmi/chains";
import { injected, walletConnect } from "wagmi/connectors";

// WalletConnect project ID
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || "";

export const config = createConfig({
  chains: [polygonAmoy, localhost],
  connectors: [
    injected(),
    ...(projectId
      ? [
          walletConnect({
            projectId,
            metadata: {
              name: "ClaimChain",
              description: "Automated Health Insurance Claims on Blockchain",
              url: "https://claimchain.app",
              icons: ["https://claimchain.app/logo.png"],
            },
          }),
        ]
      : []),
  ],
  transports: {
    [polygonAmoy.id]: http("https://rpc-amoy.polygon.technology"),
    [localhost.id]: http("http://127.0.0.1:8545"),
  },
});

// Add Polygon Amoy to MetaMask
export const addPolygonAmoyToMetaMask = async () => {
  if (typeof window === "undefined" || !window.ethereum) return;

  try {
    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [
        {
          chainId: "0x13882", // 80002 in hex
          chainName: "Polygon Amoy Testnet",
          nativeCurrency: {
            name: "MATIC",
            symbol: "MATIC",
            decimals: 18,
          },
          rpcUrls: ["https://rpc-amoy.polygon.technology"],
          blockExplorerUrls: ["https://amoy.polygonscan.com"],
        },
      ],
    });
    return true;
  } catch (error) {
    console.error("Failed to add network:", error);
    return false;
  }
};

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
    };
  }
}
