import React, { useState, useEffect, useCallback } from "react";
import { ethers } from "ethers";
import "./App.css";
import ChatWidget from "./components/ChatWidget";

/* Icons EXACTEMENT comme demandé */
const SunIcon = () => (
  <svg
    className="w-4 h-4 md:w-4 md:h-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#4befa0"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <circle cx="12" cy="12" r="4" />
    <line x1="12" y1="2" x2="12" y2="4" />
    <line x1="12" y1="20" x2="12" y2="22" />
    <line x1="4.93" y1="4.93" x2="6.34" y2="6.34" />
    <line x1="17.66" y1="17.66" x2="19.07" y2="19.07" />
    <line x1="2" y1="12" x2="4" y2="12" />
    <line x1="20" y1="12" x2="22" y2="12" />
    <line x1="4.93" y1="19.07" x2="6.34" y2="17.66" />
    <line x1="17.66" y1="6.34" x2="19.07" y2="4.93" />
  </svg>
);

const MoonIcon = () => (
  <svg
    className="w-4 h-4 md:w-4 md:h-4"
    viewBox="0 0 24 24"
    fill="none"
    stroke="#4befa0"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M21 12.79A9 9 0 0 1 12.21 3 7 7 0 0 0 12 17a7 7 0 0 0 9-4.21Z" />
  </svg>
);

/* Toggle visible + plus grand + top-right */
function ThemeToggle({ darkMode, setDarkMode }) {
  return (
    <button
      onClick={() => setDarkMode(!darkMode)}
      style={{
        width: 44,
        height: 36,
        display: "inline-flex",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 14,
        border: darkMode
          ? "1px solid rgba(255,255,255,0.10)"
          : "1px solid rgba(0,0,0,0.10)",
        background: darkMode ? "rgba(255,255,255,0.06)" : "rgba(255,255,255,0.95)",
        cursor: "pointer",
      }}
      aria-label="Toggle theme"
      title="Toggle theme"
    >
      {darkMode ? <SunIcon /> : <MoonIcon />}
    </button>
  );
}

function App() {
  const [wallet, setWallet] = useState(null);
  const [provider, setProvider] = useState(null);
  const [manualTips, setManualTips] = useState([]);
  const [aiTips, setAiTips] = useState([]);
  const [tokenBalances, setTokenBalances] = useState([]);
  const [loadingAITips, setLoadingAITips] = useState(false);
  const [darkMode, setDarkMode] = useState(true);

  // ✅ Fix clean: applique dark directement sur <html>
  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  const connectWallet = async () => {
    if (!window.ethereum) return alert("Please install MetaMask!");
    const prov = new ethers.BrowserProvider(window.ethereum);
    const accounts = await window.ethereum.request({ method: "eth_requestAccounts" });
    setWallet(accounts[0]);
    setProvider(prov);
  };

  // -------- AI TIPS (via route serverless /api/ai-tips) --------
  const getAIPersonalizedTips = useCallback(async (address, balances) => {
    const tokenInfo = balances.map((t) => `${t.symbol}:${t.amount}`).join(", ");
    const context = `Wallet: ${address}\nTokens: ${tokenInfo}`;

    try {
      setLoadingAITips(true);

      const response = await fetch("/api/ai-tips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ context }),
      });

      // IMPORTANT: si l’API renvoie du HTML (404), on montre un message clair
      const raw = await response.text();
      let data = {};
      try {
        data = raw ? JSON.parse(raw) : {};
      } catch {
        throw new Error("AI endpoint returned non-JSON (check /api routing).");
      }

      if (!response.ok) throw new Error(data?.error || "AI tips error");

      const text = (data?.tips || "").trim();

      const parsedTips = text
        .split("\n")
        .map((l) => l.trim())
        .filter((l) => l.length > 0)
        .map((l) => {
          const cleaned = l.replace(/^[-•\d.]+\s*/, "");
          return cleaned || null;
        })
        .filter(Boolean);

      return parsedTips.length > 0 ? parsedTips : ["🤖 No actionable AI tips generated."];
    } catch (err) {
      console.error("AI error:", err);
      return [`⚠️ AI error: ${err?.message || String(err)}`];
    } finally {
      setLoadingAITips(false);
    }
  }, []);
  // -------------------------------------------------------------

  const getRecommendations = useCallback(
    async (address) => {
      try {
        const tips = [];
        const balances = [];

        // ETH
        const ethBalance = await provider.getBalance(address);
        const eth = ethers.formatEther(ethBalance);
        balances.push({
          name: "Ethereum",
          symbol: "ETH",
          amount: eth,
          logo: "https://raw.githubusercontent.com/spothq/cryptocurrency-icons/master/128/color/eth.png",
        });

        // Tokens suivis
        const tokenList = [
          {
            name: "PrivacyX",
            symbol: "PRVX",
            address: "0x700509775B89e6695Da271c79c976d65846A0180",
            decimals: 18,
            logo: "https://raw.githubusercontent.com/Privacyx-org/prvx-assets/main/logo-PRVX-32x32.svg",
          },
          {
            name: "Tether",
            symbol: "USDT",
            address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
            decimals: 6,
            logo: "https://cryptologos.cc/logos/tether-usdt-logo.png?v=029",
          },
          {
            name: "Dai Stablecoin",
            symbol: "DAI",
            address: "0x6B175474E89094C44Da98b954EedeAC495271d0F",
            decimals: 18,
            logo: "https://cryptologos.cc/logos/multi-collateral-dai-dai-logo.png?v=029",
          },
        ];

        for (let token of tokenList) {
          const contract = new ethers.Contract(
            token.address,
            ["function balanceOf(address) view returns (uint256)"],
            provider
          );
          const rawBalance = await contract.balanceOf(address);
          const formatted = parseFloat(ethers.formatUnits(rawBalance, token.decimals));
          if (formatted > 0) {
            balances.push({
              name: token.name,
              symbol: token.symbol,
              amount: formatted.toFixed(4),
              logo: token.logo,
            });
          }
        }

        // Manual tips (sans lister les outils en texte marketing)
        tips.push("💡 Avoid address reuse for sensitive activity.");
        tips.push("🧊 Consider separating long-term holdings and active wallets.");
        tips.push("🧾 Prefer fresh recipient addresses for withdrawals and transfers.");

        const aiTipsFromServer = await getAIPersonalizedTips(address, balances);

        setTokenBalances(balances);
        setManualTips(tips);
        setAiTips(aiTipsFromServer);
      } catch (err) {
        console.error("Error:", err);
        setManualTips(["❌ Failed to analyze wallet."]);
        setAiTips([]);
      }
    },
    [provider, getAIPersonalizedTips]
  );

  useEffect(() => {
    if (wallet && provider) getRecommendations(wallet);
  }, [wallet, provider, getRecommendations]);

  return (
    <div className="min-h-screen bg-[#f0f0f0] text-[#111] dark:bg-[#101010] dark:text-[#eaeaea] transition-colors">
      {/* Toggle fixed */}
      <div className="fixed top-4 right-4 z-[9999]">
        <ThemeToggle darkMode={darkMode} setDarkMode={setDarkMode} />
      </div>

      <div className="mx-auto max-w-6xl px-4 md:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
          {/* LEFT */}
          <div>
            <header className="flex items-center justify-center gap-2 mb-5">
              <img
                src="https://raw.githubusercontent.com/Privacyx-org/prvx-assets/main/logo-PRVX-32x32.svg"
                alt="PrivacyX"
                className="w-9 h-9"
              />
              <h1 className="text-[#4befa0] text-3xl md:text-4xl font-semibold m-0">
                Privacyx Guardian
              </h1>
            </header>

            {wallet && (
              <div className="mb-6 flex justify-center">
                <div className="px-3 py-1.5 rounded-full border border-black/10 dark:border-white/10 bg-black/[0.03] dark:bg-white/[0.04] text-xs md:text-sm text-black/70 dark:text-white/70">
                  🧾 {wallet}
                </div>
              </div>
            )}

            <main className="max-w-[860px] mx-auto">
              {/* Bouton connect visible si pas connecté */}
              {!wallet && (
                <section className="pg-card">
                  <div className="text-center">
                    <button
                      onClick={connectWallet}
                      className="px-6 py-3 rounded-xl font-bold text-black bg-[#4befa0] hover:brightness-95 active:scale-[0.99] transition"
                    >
                      Connect Wallet
                    </button>
                  </div>
                </section>
              )}

              {/* Sections wallet-only */}
              {wallet && (
                <>
                  <section className="pg-card">
                    <h2 className="pg-title mb-4">Token Summary</h2>

                    <div className="overflow-hidden rounded-xl border border-black/10 dark:border-white/10">
                      <table className="w-full table-fixed border-collapse">
                        <thead className="bg-black/[0.03] dark:bg-white/[0.04]">
                          <tr className="text-left text-xs uppercase tracking-wide text-black/60 dark:text-white/60">
                            <th className="px-3 py-3 w-[64px]">Logo</th>
                            <th className="px-3 py-3">Token</th>
                            <th className="px-3 py-3 w-[92px]">Symbol</th>
                            <th className="px-3 py-3 w-[150px] text-right">Balance</th>
                          </tr>
                        </thead>

                        <tbody className="divide-y divide-black/10 dark:divide-white/10">
                          {tokenBalances.map((token, index) => (
                            <tr key={index} className="text-sm">
                              <td className="px-3 py-3">
                                <img
                                  src={token.logo}
                                  alt={token.symbol}
                                  className="w-6 h-6 rounded-md"
                                />
                              </td>
                              <td className="px-3 py-3 truncate">{token.name}</td>
                              <td className="px-3 py-3">{token.symbol}</td>
                              <td className="px-3 py-3 text-right font-medium tabular-nums">
                                {token.amount}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>

                  <section className="pg-card">
                    <h2 className="pg-title mb-4">Manual Tips</h2>
                    <ul className="space-y-2 text-sm leading-relaxed text-black/80 dark:text-white/80">
                      {manualTips.map((tip, index) => (
                        <li key={index} className="flex gap-2">
                          <span className="mt-[2px] text-[#4befa0]">•</span>
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                  </section>

                  <section className="pg-card">
                    <h2 className="pg-title mb-4">AI Tips</h2>
                    {loadingAITips ? (
                      <p>⏳ Generating personalized tips...</p>
                    ) : (
                      <ul className="space-y-2 text-sm leading-relaxed text-black/80 dark:text-white/80">
                        {aiTips.map((tip, index) => (
                          <li key={index} className="flex gap-2">
                            <span className="mt-[2px] text-[#4befa0]">•</span>
                            <span>{tip}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </section>
                </>
              )}

              {/* Chat TOUJOURS visible */}
              <section className="pg-card chat-section">
                <h2 className="pg-title mb-4">Chat with Privacyx Guardian</h2>

                {/* ✅ Embedded mode */}
                <ChatWidget assistantName="Privacyx Guardian" mode="embedded" />
              </section>
            </main>
          </div>

          {/* RIGHT (image) */}
          <div className="flex justify-center lg:justify-end">
            <img
              src="/agent-guardian.png"
              alt="Privacyx AI Agent"
              className="w-full max-w-[560px] rounded-2xl shadow-[0_20px_60px_rgba(0,0,0,0.35)]"
            />
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;

