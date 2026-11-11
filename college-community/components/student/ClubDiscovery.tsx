"use client";

import { useState, useTransition } from "react";
import { ClubCategory, ClubData, CLUB_CATEGORIES } from "@/types/club";
import { joinClub, leaveClub } from "@/app/actions/student-clubs";

interface ClubDiscoveryProps {
  initialClubs: ClubData[];
}

export default function ClubDiscovery({ initialClubs }: ClubDiscoveryProps) {
  const [clubs, setClubs] = useState<ClubData[]>(initialClubs);
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [pendingClubId, setPendingClubId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const [toastMessage, setToastMessage] = useState<{ text: string; type: "success" | "error" } | null>(null);

  const showToast = (text: string, type: "success" | "error") => {
    setToastMessage({ text, type });
    setTimeout(() => {
      setToastMessage(null);
    }, 3500);
  };

  // Toggle Join / Leave with optimistic UI
  const handleToggleMembership = (club: ClubData) => {
    const isCurrentlyMember = !!club.isMember;
    const newMemberState = !isCurrentlyMember;
    const newMemberCount = isCurrentlyMember
      ? Math.max(0, club.memberCount - 1)
      : club.memberCount + 1;

    setPendingClubId(club.id);

    // Optimistic update
    setClubs((prev) =>
      prev.map((c) =>
        c.id === club.id
          ? { ...c, isMember: newMemberState, memberCount: newMemberCount }
          : c
      )
    );

    startTransition(async () => {
      try {
        if (isCurrentlyMember) {
          const res = await leaveClub(club.id);
          if (res.success) {
            showToast(res.message, "success");
          } else {
            // Revert
            setClubs((prev) =>
              prev.map((c) =>
                c.id === club.id
                  ? { ...c, isMember: true, memberCount: club.memberCount }
                  : c
              )
            );
            showToast(res.message || "Failed to leave club.", "error");
          }
        } else {
          const res = await joinClub(club.id);
          if (res.success) {
            showToast(res.message, "success");
          } else {
            // Revert
            setClubs((prev) =>
              prev.map((c) =>
                c.id === club.id
                  ? { ...c, isMember: false, memberCount: club.memberCount }
                  : c
              )
            );
            showToast(res.message || "Failed to join club.", "error");
          }
        }
      } catch (err: any) {
        // Revert on error
        setClubs((prev) =>
          prev.map((c) =>
            c.id === club.id
              ? { ...c, isMember: isCurrentlyMember, memberCount: club.memberCount }
              : c
          )
        );
        showToast(err?.message || "An unexpected error occurred.", "error");
      } finally {
        setPendingClubId(null);
      }
    });
  };

  // Filtered List
  const filteredClubs = clubs.filter((c) => {
    const matchesCategory = categoryFilter === "All" || c.category === categoryFilter;
    const matchesSearch =
      searchQuery === "" ||
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (c.membershipCriteria && c.membershipCriteria.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  const getCategoryStyles = (cat: ClubCategory) => {
    switch (cat) {
      case "Tech":
        return "bg-indigo-600 text-white shadow-indigo-600/20";
      case "Cultural":
        return "bg-amber-600 text-white shadow-amber-600/20";
      case "Creative":
        return "bg-purple-600 text-white shadow-purple-600/20";
      case "Sports":
        return "bg-emerald-600 text-white shadow-emerald-600/20";
      default:
        return "bg-gray-800 text-white";
    }
  };

  return (
    <div className="space-y-8">
      {/* Toast alert */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 animate-in slide-in-from-bottom-3 duration-200">
          <div
            className={`px-4 py-3 rounded-xl shadow-xl text-xs sm:text-sm font-semibold flex items-center gap-2 ${
              toastMessage.type === "success"
                ? "bg-emerald-600 text-white shadow-emerald-600/30"
                : "bg-rose-600 text-white shadow-rose-600/30"
            }`}
          >
            <span>{toastMessage.text}</span>
          </div>
        </div>
      )}

      {/* ── Top Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-4 border-b border-gray-200">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-gray-900 tracking-tight">
            Campus Clubs &amp; Societies
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Discover student-led communities, build projects, participate in cultural events, and compete in sports.
          </p>
        </div>

        <div className="flex items-center gap-2 bg-indigo-50 border border-indigo-100 px-3.5 py-2 rounded-xl text-xs font-semibold text-indigo-700 shrink-0">
          <svg className="w-4 h-4 text-indigo-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
          </svg>
          <span>
            {clubs.filter((c) => c.isMember).length} Joined{" "}
            {clubs.filter((c) => c.isMember).length === 1 ? "Club" : "Clubs"}
          </span>
        </div>
      </div>

      {/* ── Search & Filter Controls ── */}
      <div className="bg-white rounded-2xl border border-gray-200/90 p-4 sm:p-5 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Search Input */}
          <div className="relative flex-1">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search club by name, domain, or activities (e.g. 'Coding', 'Dance', 'Robotics')..."
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm rounded-xl border border-gray-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 outline-none transition"
            />
            <svg
              className="w-4 h-4 text-gray-400 absolute left-3.5 top-3"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={2}
              stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none pt-1 border-t border-gray-100">
          <span className="text-xs font-semibold text-gray-400 shrink-0 mr-1">Filter Domain:</span>
          {["All", ...CLUB_CATEGORIES].map((cat) => {
            const count =
              cat === "All"
                ? clubs.length
                : clubs.filter((c) => c.category === cat).length;
            const isSelected = categoryFilter === cat;

            return (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl shrink-0 transition flex items-center gap-1.5 ${
                  isSelected
                    ? "bg-indigo-600 text-white shadow-xs"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <span>{cat}</span>
                <span
                  className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                    isSelected ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Responsive Grid of Club Cards ── */}
      {filteredClubs.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredClubs.map((club) => {
            const isJoined = !!club.isMember;
            const isActionInProgress = pendingClubId === club.id;

            return (
              <div
                key={club.id}
                className="rounded-2xl border border-gray-200/90 bg-white shadow-xs hover:shadow-md hover:border-indigo-200 transition-all overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Banner Image with Overlays */}
                  <div className="relative h-44 sm:h-48 w-full bg-gray-100 overflow-hidden">
                    <img
                      src={club.bannerImageUrl}
                      alt={club.name}
                      className="h-full w-full object-cover group-hover:scale-103 transition duration-300"
                    />

                    {/* Category Badge */}
                    <div className="absolute top-3 left-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase tracking-wide shadow-sm backdrop-blur-md ${getCategoryStyles(
                          club.category
                        )}`}
                      >
                        {club.category}
                      </span>
                    </div>

                    {/* Member Count Badge */}
                    <div className="absolute top-3 right-3">
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-white/95 backdrop-blur-md text-gray-800 shadow-sm border border-white/40">
                        <svg className="w-3.5 h-3.5 text-indigo-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
                        </svg>
                        {club.memberCount}
                      </span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-5 space-y-3">
                    <h3
                      className="font-extrabold text-gray-900 text-lg leading-snug group-hover:text-indigo-600 transition line-clamp-1"
                      title={club.name}
                    >
                      {club.name}
                    </h3>

                    <p
                      className="text-xs text-gray-600 line-clamp-3 leading-relaxed"
                      title={club.description}
                    >
                      {club.description}
                    </p>

                    {/* Membership Criteria (if defined) */}
                    {club.membershipCriteria && (
                      <div className="pt-2">
                        <div className="text-[11px] text-gray-600 bg-gray-50 border border-gray-100 p-2.5 rounded-xl flex items-start gap-1.5">
                          <span className="font-bold text-gray-700 shrink-0">Joining Criteria:</span>
                          <span className="line-clamp-2">{club.membershipCriteria}</span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Footer Action Button */}
                <div className="p-4 bg-gray-50/80 border-t border-gray-100">
                  <button
                    onClick={() => handleToggleMembership(club)}
                    disabled={isActionInProgress}
                    className={`w-full py-2.5 px-4 rounded-xl text-xs font-bold transition flex items-center justify-center gap-2 group/btn ${
                      isJoined
                        ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200"
                        : "bg-indigo-600 hover:bg-indigo-700 text-white shadow-md shadow-indigo-600/20"
                    } disabled:opacity-50`}
                  >
                    {isActionInProgress ? (
                      <>
                        <div className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        <span>Updating Membership...</span>
                      </>
                    ) : isJoined ? (
                      <>
                        <span className="group-hover/btn:hidden flex items-center gap-1.5">
                          <svg className="w-4 h-4 text-emerald-600" fill="none" viewBox="0 0 24 24" strokeWidth={2.5} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                          </svg>
                          Joined
                        </span>
                        <span className="hidden group-hover/btn:inline-flex items-center gap-1.5 text-rose-600">
                          <svg className="w-4 h-4 text-rose-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                          </svg>
                          Leave Club
                        </span>
                      </>
                    ) : (
                      <>
                        <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM4 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 0110.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
                        </svg>
                        Join Club
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Empty State */
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <div className="h-14 w-14 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
            </svg>
          </div>
          <h3 className="text-base font-bold text-gray-900">No Clubs Found</h3>
          <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
            {searchQuery || categoryFilter !== "All"
              ? "No clubs match your current search criteria or category filter. Try resetting filters."
              : "No campus clubs or societies have been registered yet. Check back soon!"}
          </p>
          {(searchQuery || categoryFilter !== "All") && (
            <div className="mt-4">
              <button
                onClick={() => {
                  setCategoryFilter("All");
                  setSearchQuery("");
                }}
                className="px-4 py-2 text-xs font-semibold rounded-xl bg-gray-200 text-gray-800 hover:bg-gray-300 transition"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

