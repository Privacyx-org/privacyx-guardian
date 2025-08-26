import React, { useEffect, useRef, useState } from "react";
import { FaComments, FaPaperPlane } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";

export default function ChatWidget({ assistantName = "Privacyx Guardian" }) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hello! I’m ${assistantName}. How can I help you with your on-chain privacy today?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");
  const chatEndRef = useRef(null);

  const toggleChat = () => setIsOpen((v) => !v);

  const scrollToBottom = () => {
    chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, loading]);

  async function sendChatMessage(message, history) {
    // Appelle la route serverless (clé OpenAI côté serveur)
    const r = await fetch("/api/ai-chat", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message, history }),
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const msg = data?.error || `HTTP ${r.status}`;
      throw new Error(msg);
    }
    return data.reply;
  }

  const handleSend = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setErrMsg("");
    const next = [...messages, { role: "user", content: text }];
    setMessages(next);
    setInput("");
    setLoading(true);

    try {
      const reply = await sendChatMessage(text, next);
      const safe = (reply || "").trim() || "…";
      setMessages([...next, { role: "assistant", content: safe }]);
    } catch (error) {
      console.error(error);
      setErrMsg(`⚠️ ${error.message || String(error)}`);
      setMessages([
        ...next,
        { role: "assistant", content: "⚠️ No response from the AI." },
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed bottom-6 right-6 z-50">
      <AnimatePresence>
        {!isOpen && (
          <motion.button
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            exit={{ scale: 0 }}
            onClick={toggleChat}
            className="bg-[#4befa0] text-black p-4 rounded-full shadow-xl"
            aria-label="Open chat"
          >
            <FaComments size={20} />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 50 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 50 }}
            className="bg-[#111] border border-[#4befa0] rounded-xl shadow-2xl w-96 h-[500px] flex flex-col"
          >
            <div className="flex justify-between items-center bg-[#4befa0] text-black p-3 rounded-t-xl font-semibold">
              <span>{`Chat with ${assistantName}`}</span>
              <button onClick={toggleChat} aria-label="Close chat">
                ✖
              </button>
            </div>

            <div className="flex-1 p-3 overflow-y-auto space-y-3 text-sm">
              <AnimatePresence initial={false}>
                {messages.map((msg, i) => (
                  <motion.div
                    key={i}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    className={`flex ${
                      msg.role === "user" ? "justify-end" : "justify-start"
                    }`}
                  >
                    <div
                      className={`max-w-[80%] p-3 rounded-xl whitespace-pre-wrap ${
                        msg.role === "user"
                          ? "bg-[#1a1a1a] text-white"
                          : "bg-[#2a2a2a] text-[#4befa0]"
                      }`}
                    >
                      <div className="text-xs mb-1 font-semibold opacity-70">
                        {msg.role === "user" ? "You" : assistantName}
                      </div>
                      <div className="text-sm leading-relaxed">{msg.content}</div>
                    </div>
                  </motion.div>
                ))}

                {loading && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex justify-start"
                  >
                    <div className="p-2 rounded-xl bg-[#2a2a2a] text-[#4befa0] text-xs">
                      ✍️ {assistantName} is typing...
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {errMsg && (
                <div className="text-xs text-yellow-400 mt-1">{errMsg}</div>
              )}

              <div ref={chatEndRef} />
            </div>

            <div className="p-3 border-t border-[#4befa0] flex items-center gap-2">
              <input
                type="text"
                className="flex-1 p-2 rounded-lg bg-black border border-[#4befa0] text-white text-sm focus:outline-none"
                placeholder="Ask something..."
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleSend()}
                disabled={loading}
              />
              <button
                onClick={handleSend}
                disabled={loading}
                className="text-[#4befa0]"
                aria-label="Send"
              >
                <FaPaperPlane />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

