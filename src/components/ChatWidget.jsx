import React, { useEffect, useMemo, useRef, useState } from "react";
import { FaComments, FaPaperPlane } from "react-icons/fa";
import { motion, AnimatePresence } from "framer-motion";

export default function ChatWidget({
  assistantName = "Privacyx Guardian",
  mode = "embedded", // "embedded" | "floating"
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([
    {
      role: "assistant",
      content: `Hello! I’m ${assistantName}. How can I help you today?`,
    },
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [errMsg, setErrMsg] = useState("");

  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);

  const toggleChat = () => setIsOpen((v) => !v);

  const isChatVisible = mode === "embedded" || isOpen;

  const lastUserMessage = useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i]?.role === "user") return messages[i]?.content || "";
    }
    return "";
  }, [messages]);

  const scrollToBottom = (behavior = "smooth") => {
    try {
      bottomRef.current?.scrollIntoView({ behavior, block: "end" });
    } catch {
      // no-op
    }
  };

  useEffect(() => {
    if (!isChatVisible) return;
    scrollToBottom("auto");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isChatVisible]);

  useEffect(() => {
    if (!isChatVisible) return;
    scrollToBottom("smooth");
  }, [messages, loading, isChatVisible]);

  async function sendChatMessage(message, history) {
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
      setErrMsg(`⚠️ ${error?.message || String(error)}`);
      setMessages([
        ...next,
        {
          role: "assistant",
          content: "⚠️ I couldn’t get a response right now. Please try again.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const onKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const wrapperClass =
    mode === "floating" ? "fixed bottom-6 right-6 z-50" : "w-full";

  return (
    <div className={wrapperClass}>
      <AnimatePresence>
        {mode === "floating" && !isOpen && (
          <motion.button
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={toggleChat}
            className="bg-[#4befa0] text-black p-4 rounded-full shadow-xl"
            aria-label="Open chat"
            title="Open chat"
          >
            <FaComments size={20} />
          </motion.button>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {isChatVisible && (
          <motion.div
            initial={{ opacity: 0, y: 30, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 30, scale: 0.98 }}
            transition={{ duration: 0.2 }}
            className="bg-white dark:bg-[#0f1110] border border-black/10 dark:border-white/10 text-black dark:text-white rounded-2xl shadow-2xl w-full h-[520px] max-h-[70vh] flex flex-col overflow-hidden"
          >
            <div className="flex justify-between items-center px-4 py-3 bg-black/5 dark:bg-white/5 border-b border-black/10 dark:border-white/10">
              <div className="flex flex-col">
                <span className="text-sm font-semibold text-black dark:text-white">
                  Chat with {assistantName}
                </span>
                <span className="text-xs text-black/60 dark:text-white/60">
                  Ask privacy questions • Get actionable steps
                </span>
              </div>

              {mode === "floating" && (
                <button
                  onClick={toggleChat}
                  aria-label="Close chat"
                  title="Close"
                  className="text-black/70 hover:text-black dark:text-white/70 dark:hover:text-white transition"
                >
                  ✖
                </button>
              )}
            </div>

            <div
              ref={scrollContainerRef}
              className="flex-1 px-4 py-3 overflow-y-auto space-y-3 text-sm"
            >
              <AnimatePresence initial={false}>
                {messages.map((msg, i) => {
                  const isUser = msg.role === "user";
                  return (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.18 }}
                      className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                    >
                      <div
                        className={[
                          "max-w-[84%] rounded-2xl px-3.5 py-2.5 whitespace-pre-wrap",
                          "shadow-[0_10px_30px_rgba(0,0,0,0.25)]",
                          isUser
                            ? "bg-[#4befa0] text-black"
                            : "bg-black/5 dark:bg-white/5 text-black dark:text-white border border-black/10 dark:border-white/10",
                        ].join(" ")}
                      >
                        <div
                          className={[
                            "text-[11px] mb-1 font-semibold",
                            isUser
                              ? "text-black/60"
                              : "text-black/60 dark:text-white/60",
                          ].join(" ")}
                        >
                          {isUser ? "You" : assistantName}
                        </div>
                        <div className="text-[13px] leading-relaxed">
                          {msg.content}
                        </div>
                      </div>
                    </motion.div>
                  );
                })}

                {loading && (
                  <motion.div
                    key="typing"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.18 }}
                    className="flex justify-start"
                  >
                    <div className="max-w-[84%] rounded-2xl px-3.5 py-2.5 bg-black/5 dark:bg-white/5 text-black dark:text-white border border-black/10 dark:border-white/10">
                      <div className="text-[11px] mb-1 font-semibold text-black/60 dark:text-white/60">
                        {assistantName}
                      </div>
                      <div className="text-[13px] leading-relaxed text-black/80 dark:text-white/80">
                        typing<span className="animate-pulse">…</span>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {errMsg && (
                <div className="text-[12px] text-yellow-300/90 mt-1">
                  {errMsg}
                </div>
              )}

              <div ref={bottomRef} />
            </div>

            <div className="px-3 py-3 border-t border-black/10 dark:border-white/10 bg-black/5 dark:bg-black/20">
              <div className="px-1 pb-2 text-[11px] text-black/50 dark:text-white/50">
                Press{" "}
                <span className="text-black/70 dark:text-white/70 font-semibold">
                  Enter
                </span>{" "}
                to send •{" "}
                <span className="text-black/70 dark:text-white/70 font-semibold">
                  Shift+Enter
                </span>{" "}
                for a new line
                {lastUserMessage ? (
                  <span className="ml-2 text-black/30 dark:text-white/30">
                    (last: “{lastUserMessage.slice(0, 36)}
                    {lastUserMessage.length > 36 ? "…" : ""}”)
                  </span>
                ) : null}
              </div>

              <div className="flex items-end gap-2">
                <textarea
                  rows={2}
                  className="flex-1 resize-none p-3 rounded-xl bg-black/5 dark:bg-black/40 border border-black/10 dark:border-white/10 text-black dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-[#4befa0]/40"
                  placeholder="Ask something… (e.g., “How do I anonymize a transfer safely?”)"
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  disabled={loading}
                />

                <button
                  onClick={handleSend}
                  disabled={loading || !input.trim()}
                  className={[
                    "h-[44px] w-[44px] rounded-xl flex items-center justify-center",
                    "border border-black/10 dark:border-white/10",
                    loading || !input.trim()
                      ? "bg-black/5 dark:bg-white/5 text-black/40 dark:text-white/40"
                      : "bg-[#4befa0] text-black",
                  ].join(" ")}
                  aria-label="Send"
                  title="Send"
                >
                  <FaPaperPlane />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

