"use client";

import { useState, useTransition, useEffect } from "react";
import ToastContainer, { ToastMessage } from "@/components/admin/Toast";
import { ChannelData, ChannelType, CHANNEL_TYPES, MessageData } from "@/types/chat";
import {
  createAdminChannel,
  deleteAdminChannel,
  deleteAdminMessage,
  getAdminChannelMessages,
} from "@/app/actions/admin-chat";
import CascadingScopeSelector from "@/components/admin/CascadingScopeSelector";
import type { AcademicDeptOption } from "@/types/audience";
import type { ScopeFormValues } from "@/lib/audience";

interface DiscussionModerationProps {
  initialChannels: ChannelData[];
  initialMessages: MessageData[];
  availableClubs: { id: string; name: string; category: string }[];
  departments?: AcademicDeptOption[];
}

const defaultScope: ScopeFormValues = {
  departmentIds: [],
  departmentNames: [],
  courseIds: [],
  courseNames: [],
  semesterIds: [],
  semesterNames: [],
  sectionIds: [],
  sectionNames: [],
};

export default function DiscussionModeration({
  initialChannels,
  initialMessages,
  availableClubs,
  departments = [],
}: DiscussionModerationProps) {
  const [channels, setChannels] = useState<ChannelData[]>(initialChannels);
  const [selectedChannelId, setSelectedChannelId] = useState<string>(
    initialChannels[0]?.id || ""
  );
  const [messages, setMessages] = useState<MessageData[]>(initialMessages);
  const [isPending, startTransition] = useTransition();
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  // Create Channel Form State
  const [newChannelName, setNewChannelName] = useState("");
  const [newChannelType, setNewChannelType] = useState<ChannelType>("Global");
  const [selectedClubId, setSelectedClubId] = useState("");
  const [newChannelDesc, setNewChannelDesc] = useState("");
  const [scopeValues, setScopeValues] = useState<ScopeFormValues>(defaultScope);
  const [isCreatingChannel, setIsCreatingChannel] = useState(false);

  const addToast = (message: string, type: "success" | "error" | "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((prev) => [...prev, { id, message, type }]);
  };

  const removeToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const selectedChannel = channels.find((c) => c.id === selectedChannelId);

  // Fetch messages when selected channel changes
  const loadChannelMessages = (channelId: string) => {
    setSelectedChannelId(channelId);
    startTransition(async () => {
      const msgs = await getAdminChannelMessages(channelId);
      setMessages(msgs);
    });
  };

  const handleCreateChannel = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newChannelName.trim()) {
      addToast("Channel name is required.", "error");
      return;
    }

    if (newChannelType === "Club" && !selectedClubId) {
      addToast("Please select an existing club for Club-type channels.", "error");
      return;
    }

    startTransition(async () => {
      const res = await createAdminChannel({
        name: newChannelName.trim(),
        type: newChannelType,
        associatedId: newChannelType === "Club" ? selectedClubId : undefined,
        description: newChannelDesc.trim(),
        scope: newChannelType === "Targeted Academic Group" ? scopeValues : undefined,
      });

      if (res.success && res.channel) {
        setChannels((prev) => [...prev, res.channel!]);
        setSelectedChannelId(res.channel.id);
        setMessages([]);
        setNewChannelName("");
        setSelectedClubId("");
        setNewChannelDesc("");
        setScopeValues(defaultScope);
        setIsCreatingChannel(false);
        addToast(res.message, "success");
      } else {
        addToast(res.message || "Failed to create channel.", "error");
      }
    });
  };

  const handleDeleteChannel = (channelId: string, channelName: string) => {
    if (
      !confirm(
        `Are you sure you want to permanently delete #${channelName}? All messages in this channel will be erased.`
      )
    ) {
      return;
    }

    startTransition(async () => {
      const res = await deleteAdminChannel(channelId);
      if (res.success) {
        const remaining = channels.filter((c) => c.id !== channelId);
        setChannels(remaining);
        if (selectedChannelId === channelId) {
          const nextId = remaining[0]?.id || "";
          setSelectedChannelId(nextId);
          if (nextId) {
            const nextMsgs = await getAdminChannelMessages(nextId);
            setMessages(nextMsgs);
          } else {
            setMessages([]);
          }
        }
        addToast(res.message, "success");
      } else {
        addToast(res.message, "error");
      }
    });
  };

  const handleDeleteMessage = (messageId: string) => {
    startTransition(async () => {
      const res = await deleteAdminMessage(messageId);
      if (res.success) {
        setMessages((prev) => prev.filter((m) => m.id !== messageId));
        addToast("Message deleted by moderator.", "success");
      } else {
        addToast(res.message, "error");
      }
    });
  };

  return (
    <div className="space-y-6">
      <ToastContainer toasts={toasts} onDismiss={removeToast} />

      {/* ── Top Header / Channel Creator Toggle ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-gray-200 shadow-xs">
        <div>
          <h2 className="text-base font-bold text-gray-900">Chat Moderation &amp; Channels</h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Manage global, club, and cohort discussion rooms and review live student messages.
          </p>
        </div>

        <button
          onClick={() => setIsCreatingChannel(!isCreatingChannel)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-xl shadow-xs transition shrink-0"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
          </svg>
          {isCreatingChannel ? "Cancel" : "Create New Channel"}
        </button>
      </div>

      {/* ── Channel Creation Drawer / Form ── */}
      {isCreatingChannel && (
        <form
          onSubmit={handleCreateChannel}
          className="bg-gray-50 border border-indigo-100 p-5 rounded-2xl space-y-4 animate-in fade-in duration-150"
        >
          <div className="flex items-center justify-between border-b border-indigo-100/70 pb-3">
            <div>
              <h3 className="font-bold text-xs uppercase tracking-wide text-indigo-900">
                Create Channel Room
              </h3>
              <p className="text-[11px] text-gray-500 mt-0.5">
                Setup a new campus-wide, club-exclusive, or targeted academic student discussion room.
              </p>
            </div>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-200">
              {newChannelType}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Scope / Type <span className="text-red-500">*</span>
              </label>
              <select
                value={newChannelType}
                onChange={(e) => {
                  const type = e.target.value as ChannelType;
                  setNewChannelType(type);
                  if (type !== "Club") {
                    setSelectedClubId("");
                  }
                  if (type !== "Targeted Academic Group") {
                    setScopeValues(defaultScope);
                  }
                }}
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
              >
                <option value="Global">Global</option>
                <option value="Club">Club</option>
                <option value="Targeted Academic Group">Targeted Academic Group</option>
              </select>
            </div>

            {/* If Club type selected, show dynamic Clubs dropdown */}
            {newChannelType === "Club" && (
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Select Club <span className="text-red-500">*</span>
                </label>
                <select
                  value={selectedClubId}
                  onChange={(e) => {
                    const clubId = e.target.value;
                    setSelectedClubId(clubId);
                    const chosen = availableClubs.find((c) => c.id === clubId);
                    if (chosen) {
                      const slug = chosen.name
                        .toLowerCase()
                        .replace(/[^a-z0-9_-]+/g, "-")
                        .replace(/^-+|-+$/g, "");
                      setNewChannelName(slug);
                      if (!newChannelDesc) {
                        setNewChannelDesc(`Official discussions for ${chosen.name}`);
                      }
                    }
                  }}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                  required
                >
                  <option value="">-- Choose an Existing Club --</option>
                  {availableClubs.map((club) => (
                    <option key={club.id} value={club.id}>
                      {club.name} ({club.category})
                    </option>
                  ))}
                </select>
                {availableClubs.length === 0 && (
                  <p className="text-[10px] text-amber-600 mt-1">
                    No clubs found. Create a club in the Clubs section first.
                  </p>
                )}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Channel Name (Slug) <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <span className="absolute left-3 top-2.5 text-gray-400 text-xs font-mono">#</span>
                <input
                  type="text"
                  value={newChannelName}
                  onChange={(e) => setNewChannelName(e.target.value)}
                  placeholder={
                    newChannelType === "Targeted Academic Group"
                      ? "e.g. btech-cse-sem5 or mechanical-engineering"
                      : newChannelType === "Club"
                      ? "e.g. gdsc-tech"
                      : "e.g. placements-prep or hackathons"
                  }
                  className="w-full pl-7 pr-3 py-2 text-xs rounded-xl border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1">
                Channel Description
              </label>
              <input
                type="text"
                value={newChannelDesc}
                onChange={(e) => setNewChannelDesc(e.target.value)}
                placeholder="Topic or guidelines for this room..."
                className="w-full px-3 py-2 text-xs rounded-xl border border-gray-300 bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100 outline-none"
              />
            </div>
          </div>

          {/* If Targeted Academic Group selected, render CascadingScopeSelector */}
          {newChannelType === "Targeted Academic Group" && (
            <div className="pt-3 border-t border-gray-200">
              <div className="mb-2">
                <h4 className="text-xs font-bold text-gray-800 uppercase tracking-wide">
                  Target Audience Academic Scope
                </h4>
                <p className="text-[11px] text-gray-500">
                  Restrict channel access to specific academic cohorts. Select &quot;All&quot; at any level for broad access across departments, courses, semesters, or sections.
                </p>
              </div>
              <CascadingScopeSelector
                departments={departments}
                value={scopeValues}
                onChange={setScopeValues}
                disabled={isPending}
              />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsCreatingChannel(false);
                setScopeValues(defaultScope);
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-gray-600 hover:text-gray-900 bg-gray-200/80 rounded-lg transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="px-4 py-1.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition"
            >
              {isPending ? "Saving..." : "Save Channel"}
            </button>
          </div>
        </form>
      )}

      {/* ── Main Moderation Dual Pane ── */}
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Left: Channels List */}
        <div className="lg:col-span-1 rounded-2xl border border-gray-200 bg-white shadow-xs p-4 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-gray-100">
            <h3 className="font-bold text-xs uppercase tracking-wide text-gray-600">
              Channels ({channels.length})
            </h3>
          </div>

          <div className="space-y-1 max-h-[500px] overflow-y-auto pr-1">
            {channels.map((c) => {
              const isSelected = c.id === selectedChannelId;
              return (
                <button
                  key={c.id}
                  onClick={() => loadChannelMessages(c.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs font-semibold transition flex flex-col gap-1 ${
                    isSelected
                      ? "bg-indigo-50 text-indigo-700 border border-indigo-200 shadow-xs"
                      : "text-gray-700 hover:bg-gray-100 border border-transparent"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 w-full">
                    <span className="truncate font-bold">#{c.name}</span>
                    <span
                      className={`text-[10px] px-1.5 py-0.5 rounded font-bold uppercase shrink-0 ${
                        c.type === "Global"
                          ? "bg-blue-100 text-blue-700"
                          : c.type === "Club"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {c.type === "Targeted Academic Group" ? "Academic" : c.type}
                    </span>
                  </div>
                  {c.targetScopeLabel && (
                    <span className="text-[10px] text-gray-500 font-normal truncate block">
                      🎯 {c.targetScopeLabel}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Message Feed & Moderation */}
        <div className="lg:col-span-3 rounded-2xl border border-gray-200 bg-white shadow-xs overflow-hidden flex flex-col h-[600px]">
          {selectedChannel ? (
            <>
              {/* Channel Header */}
              <div className="p-4 border-b border-gray-100 bg-gray-50/70 flex items-center justify-between">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-extrabold text-gray-900 text-sm">
                      #{selectedChannel.name}
                    </span>
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded uppercase ${
                        selectedChannel.type === "Global"
                          ? "bg-blue-100 text-blue-700"
                          : selectedChannel.type === "Club"
                          ? "bg-amber-100 text-amber-700"
                          : "bg-emerald-100 text-emerald-700"
                      }`}
                    >
                      {selectedChannel.type}
                    </span>
                    {selectedChannel.targetScopeLabel && (
                      <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 px-2.5 py-0.5 rounded-md border border-emerald-200">
                        🎯 {selectedChannel.targetScopeLabel}
                      </span>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-0.5 truncate max-w-md">
                    {selectedChannel.description || "Active community discussion"}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => loadChannelMessages(selectedChannel.id)}
                    className="p-1.5 text-xs text-gray-500 hover:text-indigo-600 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition"
                    title="Refresh message feed"
                  >
                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99" />
                    </svg>
                  </button>
                  <button
                    onClick={() => handleDeleteChannel(selectedChannel.id, selectedChannel.name)}
                    className="px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 border border-red-200 rounded-lg transition"
                  >
                    Delete Channel
                  </button>
                </div>
              </div>

              {/* Message List */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages.length > 0 ? (
                  messages.map((m) => (
                    <div
                      key={m.id}
                      className="p-3 rounded-xl border border-gray-100 bg-gray-50/60 hover:bg-white hover:border-gray-200 transition flex items-start justify-between gap-4 group"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-900 text-xs">
                            {m.senderName}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>
                          <span className="text-[10px] text-gray-400 font-mono">
                            ID: {m.senderId.slice(-6)}
                          </span>
                        </div>
                        <p className="text-xs text-gray-700 leading-relaxed break-words">
                          {m.content}
                        </p>
                      </div>

                      <button
                        onClick={() => handleDeleteMessage(m.id)}
                        className="px-2 py-1 text-[11px] font-semibold text-red-600 hover:bg-red-50 border border-transparent hover:border-red-200 rounded-md transition opacity-0 group-hover:opacity-100 shrink-0"
                        title="Delete inappropriate or spam message"
                      >
                        Delete Message
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-center text-gray-400 text-xs">
                    <p className="font-semibold text-gray-600">No messages in #{selectedChannel.name} yet</p>
                    <p className="mt-1">Messages sent by students in this room will stream here for review.</p>
                  </div>
                )}
              </div>
            </>
          ) : (
            <div className="h-full flex items-center justify-center text-gray-400 text-xs">
              Select or create a channel to begin moderating.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

