"use client";

import { useState, useEffect, useRef, useTransition, useCallback } from "react";
import { ChannelData, MessageData } from "@/types/chat";
import { getMessages, sendMessage } from "@/app/actions/chat";

// Global Intl DateTimeFormatter to maintain consistency across renders
const timeFormatter = new Intl.DateTimeFormat("en-US", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: true,
});

interface ChatRoomProps {
  initialChannels: ChannelData[];
  initialActiveChannelId: string;
  initialMessages: MessageData[];
  currentUserId: string;
  currentUserName: string;
}

export default function ChatRoom({
  initialChannels,
  initialActiveChannelId,
  initialMessages,
  currentUserId,
  currentUserName,
}: ChatRoomProps) {
  const [channels, setChannels] = useState<ChannelData[]>(initialChannels);
  const [activeChannelId, setActiveChannelId] = useState<string>(initialActiveChannelId);
  const [messages, setMessages] = useState<MessageData[]>(initialMessages);
  const [inputText, setInputText] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const chatScrollContainerRef = useRef<HTMLDivElement>(null);
  const [isPending, startTransition] = useTransition();

  // Sync state if initialChannels updates
  useEffect(() => {
    setChannels(initialChannels);
    if (!activeChannelId && initialChannels.length > 0) {
      setActiveChannelId(initialChannels[0].id);
    }
  }, [initialChannels, activeChannelId]);

  const activeChannel = channels.find((c) => c.id === activeChannelId) || (channels.length > 0 ? channels[0] : null);

  // Smooth scroll to bottom
  const scrollToBottom = useCallback((smooth = true) => {
    messagesEndRef.current?.scrollIntoView({
      behavior: smooth ? "smooth" : "auto",
      block: "end",
    });
  }, []);

  // Snap to bottom on initial load
  useEffect(() => {
    scrollToBottom(false);
  }, [activeChannelId, scrollToBottom]);

  // When active channel changes, load its messages
  const handleSelectChannel = (channelId: string) => {
    if (channelId === activeChannelId) return;
    setActiveChannelId(channelId);
    setMobileSidebarOpen(false);

    startTransition(async () => {
      const msgs = await getMessages(channelId);
      setMessages(msgs);
      setTimeout(() => scrollToBottom(false), 50);
    });
  };

  // Client-side Polling: fetch new messages every 3.5 seconds
  useEffect(() => {
    if (!activeChannelId) return;

    const intervalId = setInterval(async () => {
      try {
        const latestMsgs = await getMessages(activeChannelId);

        setMessages((prevMsgs) => {
          // Compare last message ID or length to avoid needless re-renders
          const prevLastId = prevMsgs[prevMsgs.length - 1]?.id;
          const nextLastId = latestMsgs[latestMsgs.length - 1]?.id;

          if (prevLastId !== nextLastId || prevMsgs.length !== latestMsgs.length) {
            // New message arrived
            setTimeout(() => scrollToBottom(true), 50);
            return latestMsgs;
          }
          return prevMsgs;
        });
      } catch (err) {
        console.warn("Chat polling failed silently:", err);
      }
    }, 3500);

    return () => clearInterval(intervalId);
  }, [activeChannelId, scrollToBottom]);

  // Handle Send Message
  const handleSendMessage = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const content = inputText.trim();
    if (!content || isSending || !activeChannelId) return;

    setIsSending(true);
    setInputText("");

    // Optimistic message append
    const tempId = `temp-${Date.now()}`;
    const optimisticMsg: MessageData = {
      id: tempId,
      channelId: activeChannelId,
      senderId: currentUserId,
      senderName: currentUserName,
      content,
      createdAt: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticMsg]);
    setTimeout(() => scrollToBottom(true), 50);

    try {
      const res = await sendMessage(activeChannelId, content);
      if (res.success && res.message) {
        setMessages((prev) =>
          prev.map((m) => (m.id === tempId ? res.message! : m))
        );
      } else {
        // Rollback optimistic message on error
        setMessages((prev) => prev.filter((m) => m.id !== tempId));
        alert(res.error || "Failed to deliver message. Please retry.");
      }
    } catch {
      setMessages((prev) => prev.filter((m) => m.id !== tempId));
      alert("Network error: Could not send message.");
    } finally {
      setIsSending(false);
    }
  };

  // Channel grouping
  const globalChannels = channels.filter((c) => c.type === "Global");
  const clubChannels = channels.filter((c) => c.type === "Club");
  const academicChannels = channels.filter(
    (c) => c.type === "Targeted Academic Group" || c.type === "Cohort"
  );

  return (
    <div className="flex h-[calc(100vh-4rem)] w-full overflow-hidden bg-white">
      {/* ── Left Sidebar (Desktop + Mobile Slide-over) ── */}
      <aside
        className={`fixed inset-y-16 left-0 z-40 w-72 md:static md:inset-auto md:w-64 lg:w-72 shrink-0 border-r border-gray-200 bg-gray-50 flex flex-col transition-transform duration-200 ease-in-out ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        }`}
      >
        {/* Sidebar Header */}
        <div className="p-4 border-b border-gray-200/90 flex items-center justify-between bg-white/70">
          <div>
            <h2 className="text-sm font-extrabold text-gray-900 tracking-tight flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              Community Channels
            </h2>
            <p className="text-[11px] text-gray-500">Real-time student forums</p>
          </div>

          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="md:hidden p-1.5 rounded-lg text-gray-400 hover:text-gray-700"
          >
            &times;
          </button>
        </div>

        {/* Channels Navigation List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-6">
          {/* Global Channels */}
          <div>
            <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
              🌐 Campus Global ({globalChannels.length})
            </p>
            {globalChannels.length > 0 ? (
              <div className="space-y-0.5">
                {globalChannels.map((c) => {
                  const isActive = c.id === activeChannelId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectChannel(c.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 group ${
                        isActive
                          ? "bg-[#c01026] text-white shadow-sm shadow-red-900/30"
                          : "text-gray-700 hover:bg-gray-200/70"
                      }`}
                    >
                      <span className={isActive ? "text-red-100 font-mono" : "text-gray-400 font-mono"}>
                        #
                      </span>
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-2 text-[11px] text-gray-400 italic">
                No global channels created yet.
              </p>
            )}
          </div>

          {/* Joined Club Channels */}
          <div>
            <div className="px-2 flex items-center justify-between mb-1.5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                👥 My Clubs ({clubChannels.length})
              </p>
            </div>
            {clubChannels.length > 0 ? (
              <div className="space-y-0.5">
                {clubChannels.map((c) => {
                  const isActive = c.id === activeChannelId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectChannel(c.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 group ${
                        isActive
                          ? "bg-[#c01026] text-white shadow-sm shadow-red-900/30"
                          : "text-gray-700 hover:bg-gray-200/70"
                      }`}
                    >
                      <span className={isActive ? "text-amber-200 font-mono" : "text-amber-500 font-mono"}>
                        #
                      </span>
                      <span className="truncate">{c.name}</span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="px-2 text-[11px] text-gray-400 italic">
                Join campus clubs in the Clubs tab to unlock private club rooms.
              </p>
            )}
          </div>

          {/* Targeted Academic Group Channels */}
          {academicChannels.length > 0 && (
            <div>
              <p className="px-2 text-[10px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                🎓 Targeted Academic Groups ({academicChannels.length})
              </p>
              <div className="space-y-0.5">
                {academicChannels.map((c) => {
                  const isActive = c.id === activeChannelId;
                  return (
                    <button
                      key={c.id}
                      onClick={() => handleSelectChannel(c.id)}
                      className={`w-full text-left px-2.5 py-2 rounded-xl text-xs font-semibold transition flex items-center gap-2 group ${
                        isActive
                          ? "bg-[#c01026] text-white shadow-sm shadow-red-900/30"
                          : "text-gray-700 hover:bg-gray-200/70"
                      }`}
                    >
                      <span className={isActive ? "text-emerald-200 font-mono" : "text-emerald-500 font-mono"}>
                        #
                      </span>
                      <div className="min-w-0 flex-1">
                        <span className="truncate block">{c.name}</span>
                        {c.targetScopeLabel && (
                          <span
                            className={`text-[10px] truncate block font-normal ${
                              isActive ? "text-red-100" : "text-gray-400"
                            }`}
                          >
                            {c.targetScopeLabel}
                          </span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Current User Pill at Sidebar Bottom */}
        <div className="p-3 border-t border-gray-200/90 bg-white/70 flex items-center gap-2.5">
          <div className="h-8 w-8 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-xs shrink-0 shadow-xs">
            {currentUserName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold text-gray-900 truncate">{currentUserName}</p>
            <p className="text-[10px] text-emerald-600 flex items-center gap-1">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500 inline-block" />
              Connected
            </p>
          </div>
        </div>
      </aside>

      {/* Backdrop overlay for mobile sidebar */}
      {mobileSidebarOpen && (
        <div
          onClick={() => setMobileSidebarOpen(false)}
          className="fixed inset-0 z-30 bg-gray-900/40 backdrop-blur-xs md:hidden"
        />
      )}

      {/* ── Main Chat Area ── */}
      <main className="flex-1 flex flex-col h-full min-w-0 overflow-hidden bg-white">
        {/* Chat Channel Header */}
        <div className="h-14 px-4 sm:px-6 border-b border-gray-200 flex items-center justify-between shrink-0 bg-white">
          <div className="flex items-center gap-3 min-w-0">
            {/* Mobile Hamburger to open sidebar */}
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="md:hidden p-1.5 -ml-1 text-gray-600 hover:text-gray-900 rounded-lg hover:bg-gray-100"
              title="View channels"
            >
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>

            <div className="flex items-center gap-2 min-w-0">
              <span className="text-lg font-mono font-bold text-indigo-600">#</span>
              <h3 className="text-base font-extrabold text-gray-900 tracking-tight truncate">
                {activeChannel ? activeChannel.name : "no-channel-selected"}
              </h3>
              {activeChannel && (
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase hidden sm:inline-block ${
                    activeChannel.type === "Global"
                      ? "bg-blue-50 text-blue-700 border border-blue-100"
                      : activeChannel.type === "Club"
                      ? "bg-amber-50 text-amber-700 border border-amber-100"
                      : "bg-emerald-50 text-emerald-700 border border-emerald-100"
                  }`}
                >
                  {activeChannel.type}
                </span>
              )}
              {activeChannel?.targetScopeLabel && (
                <span className="hidden md:inline-block text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200 truncate max-w-xs">
                  🎯 {activeChannel.targetScopeLabel}
                </span>
              )}
            </div>

            {activeChannel?.description && (
              <span className="hidden lg:inline text-xs text-gray-400 border-l border-gray-200 pl-3 truncate max-w-sm">
                {activeChannel.description}
              </span>
            )}
          </div>

          <div className="text-[11px] text-gray-400 font-medium hidden sm:flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-emerald-500 animate-ping inline-block" />
            Live Sync
          </div>
        </div>

        {/* ── Scrollable Chat Messages Feed ── */}
        <div
          ref={chatScrollContainerRef}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4"
        >
          {messages.length > 0 ? (
            messages.map((m, idx) => {
              const isMe = m.senderId === currentUserId;
              const timeString = (() => {
                try {
                  return timeFormatter.format(new Date(m.createdAt));
                } catch {
                  return "";
                }
              })();

              return (
                <div
                  key={m.id || idx}
                  className={`flex items-end gap-2.5 ${isMe ? "justify-end" : "justify-start"}`}
                >
                  {/* Avatar for other students */}
                  {!isMe && (
                    <div className="h-7 w-7 rounded-full bg-gradient-to-tr from-indigo-500 to-purple-600 text-white font-bold text-[10px] flex items-center justify-center shrink-0 select-none shadow-xs">
                      {m.senderName.charAt(0).toUpperCase()}
                    </div>
                  )}

                  {/* Message Bubble Container */}
                  <div className={`max-w-[82%] sm:max-w-md md:max-w-lg space-y-1 ${isMe ? "items-end" : "items-start"}`}>
                    {/* Sender Name for incoming messages */}
                    {!isMe && (
                      <div className="flex items-center gap-2 pl-1">
                        <span className="text-[11px] font-bold text-gray-700">
                          {m.senderName}
                        </span>
                        <span
                          suppressHydrationWarning={true}
                          className="text-[10px] text-gray-400 font-mono"
                        >
                          {timeString}
                        </span>
                      </div>
                    )}

                    {/* Bubble */}
                    <div
                      className={`px-4 py-2.5 text-xs sm:text-sm leading-relaxed break-words shadow-xs ${
                        isMe
                          ? "bg-[#c01026] text-white rounded-2xl rounded-tr-xs"
                          : "bg-white text-gray-900 border border-gray-200/90 rounded-2xl rounded-tl-xs"
                      }`}
                    >
                      <p>{m.content}</p>
                    </div>

                    {/* Timestamp for my messages */}
                    {isMe && (
                      <div className="text-right pr-1">
                        <span
                          suppressHydrationWarning={true}
                          className="text-[10px] text-gray-400 font-mono"
                        >
                          {timeString}
                        </span>
                      </div>
                    )}
                  </div>
                </div>
              );
            })
          ) : (
            <div className="h-full flex flex-col items-center justify-center text-center p-6 text-gray-400">
              <div className="h-12 w-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
                </svg>
              </div>
              <h4 className="font-bold text-gray-900 text-sm">
                {activeChannel ? `Welcome to #${activeChannel.name}!` : "No Channel Available"}
              </h4>
              <p className="text-xs text-gray-500 mt-1 max-w-sm">
                {activeChannel
                  ? `This is the start of the #${activeChannel.name} discussion room. Be the first student to send a message!`
                  : "You don't have access to any channels yet. Join a club or wait for an admin to create global channels."}
              </p>
            </div>
          )}
          {/* Scroll anchor */}
          <div ref={messagesEndRef} />
        </div>

        {/* ── Fixed Bottom Message Input ── */}
        <div className="p-3 sm:p-4 border-t border-gray-200 bg-gray-50/70 shrink-0">
          <form onSubmit={handleSendMessage} className="flex items-center gap-2">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder={
                activeChannel
                  ? `Message #${activeChannel.name} (Press Enter to send)...`
                  : "No channel selected..."
              }
              className="flex-1 px-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-300 bg-white focus:border-[#c01026] focus:ring-2 focus:ring-red-100 outline-none transition disabled:bg-gray-100 disabled:cursor-not-allowed"
              disabled={isSending || !activeChannel}
            />

            <button
              type="submit"
              disabled={!inputText.trim() || isSending || !activeChannel}
              className="px-4 py-2.5 rounded-xl bg-[#c01026] hover:bg-[#a00d20] text-white text-xs sm:text-sm font-bold shadow-md shadow-red-900/20 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-1.5 shrink-0"
            >
              {isSending ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Send</span>
                  <svg className="w-3.5 h-3.5 rotate-45 -mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                  </svg>
                </>
              )}
            </button>
          </form>
        </div>
      </main>
    </div>
  );
}

