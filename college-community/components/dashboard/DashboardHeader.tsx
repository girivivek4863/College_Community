"use client";

import { useState, useEffect, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import StudentProfileDropdown from "@/components/student/StudentProfileDropdown";

interface DashboardHeaderProps {
  displayName: string;
  rollNumber: string;
  email: string;
  avatar?: string;
}

const NAV_LINKS = [
  {
    href: "/dashboard",
    label: "Dashboard",
    exact: true,
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
      </svg>
    ),
  },
  {
    href: "/dashboard/resources",
    label: "Academic Resources",
    exact: false,
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25" />
      </svg>
    ),
  },
  {
    href: "/dashboard/lost-and-found",
    label: "Lost & Found",
    exact: false,
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 15.75l-2.489-2.489m0 0a3.375 3.375 0 10-4.773-4.773 3.375 3.375 0 004.774 4.774zM21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/clubs",
    label: "Clubs",
    exact: false,
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
      </svg>
    ),
  },
  {
    href: "/dashboard/chat",
    label: "Chat",
    exact: false,
    icon: (
      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.8} stroke="currentColor">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.625 12a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H8.25m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0H12m4.125 0a.375.375 0 11-.75 0 .375.375 0 01.75 0zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 01-2.555-.337A5.972 5.972 0 015.41 20.97a5.969 5.969 0 01-.474-.065 4.48 4.48 0 00.978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25z" />
      </svg>
    ),
  },
];

export default function DashboardHeader({
  displayName,
  rollNumber,
  email,
  avatar,
}: DashboardHeaderProps) {
  const pathname = usePathname();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // Lock body scroll when sidebar is open
  useEffect(() => {
    if (sidebarOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [sidebarOpen]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSidebarOpen(false);
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const isActive = (link: { href: string; exact: boolean }) =>
    link.exact ? pathname === link.href : pathname === link.href || pathname.startsWith(link.href + "/");

  return (
    <>
      {/* ── Top Header Bar ── */}
      <header className="sticky top-0 z-30 border-b border-gray-200/80 bg-white/90 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Mobile menu trigger + Desktop logo + Nav */}
          <div className="flex items-center gap-4">
            {/* Mobile: Circular avatar as hamburger trigger */}
            <button
              type="button"
              className="md:hidden flex-shrink-0 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c01026] rounded-full"
              onClick={() => setSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Image
                src="/cropped_circle_image.png"
                alt="Menu"
                width={40}
                height={40}
                className="rounded-full cursor-pointer object-cover ring-2 ring-gray-100 hover:ring-red-200 transition"
              />
            </button>

            {/* Desktop: University Logo */}
            <Link href="/dashboard" className="hidden md:flex items-center">
              <Image
                src="/college_logo.png"
                alt="GEHU Logo"
                width={200}
                height={60}
                className="hidden md:block object-contain"
                priority
              />
            </Link>

            {/* Desktop Navigation */}
            <nav className="hidden md:flex items-center gap-1 pl-4 border-l border-gray-200 h-16">
              {NAV_LINKS.map((link) => {
                const active = isActive(link);
                return (
                  <Link
                    key={link.href}
                    href={link.href}
                    className={`inline-flex items-center h-full px-3 text-xs font-semibold border-b-2 transition ${
                      active
                        ? "text-[#c01026] border-[#c01026] font-bold"
                        : "text-gray-600 border-transparent hover:text-[#c01026]"
                    }`}
                  >
                    {link.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {/* Right: Glassmorphism Search Bar + Profile picture dropdown */}
          <div className="flex items-center gap-3 sm:gap-4">
            {/* Sleek Glassmorphism Search Bar */}
            <div className="relative flex items-center">
              <svg
                className="absolute left-3.5 h-4 w-4 text-gray-400 pointer-events-none"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={2}
                stroke="currentColor"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                type="text"
                placeholder="Search..."
                className="w-36 xs:w-44 sm:w-60 md:w-72 pl-9 pr-4 py-2 text-xs sm:text-sm bg-white/20 hover:bg-white/40 focus:bg-white/80 backdrop-blur-md border border-gray-300 rounded-full text-gray-800 placeholder-gray-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-[#c01026]/20 focus:border-[#c01026] transition-all duration-200"
              />
            </div>

            <StudentProfileDropdown
              name={displayName}
              email={email}
              avatar={avatar}
              rollNumber={rollNumber}
            />
          </div>
        </div>
      </header>

      {/* ── Mobile Sidebar Drawer ── */}
      {/* Backdrop overlay */}
      <div
        className={`fixed inset-0 z-40 bg-black/40 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          sidebarOpen ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
        }`}
        aria-hidden="true"
        onClick={() => setSidebarOpen(false)}
      />

      {/* Drawer panel */}
      <div
        ref={sidebarRef}
        className={`fixed left-0 top-0 z-50 h-full w-72 bg-white shadow-2xl flex flex-col transition-transform duration-300 ease-in-out md:hidden ${
          sidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        role="dialog"
        aria-modal="true"
        aria-label="Navigation menu"
      >
        {/* Sidebar Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
          <Image
            src="/college_logo.png"
            alt="GEHU Logo"
            width={160}
            height={48}
            className="object-contain h-9 w-auto"
            priority
          />
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="p-1.5 rounded-lg text-gray-500 hover:bg-gray-100 hover:text-gray-900 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[#c01026]"
            aria-label="Close navigation menu"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Student identity in sidebar */}
        <div className="px-5 py-4 border-b border-gray-100 bg-gray-50/60">
          <p className="text-sm font-bold text-gray-900 truncate">{displayName}</p>
          <p className="text-xs text-gray-500 font-mono mt-0.5">{rollNumber}</p>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setSidebarOpen(false)}
              className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition ${
                isActive(link)
                  ? "bg-[#c01026] text-white shadow-sm shadow-red-600/20"
                  : "text-gray-700 hover:bg-gray-100 hover:text-[#c01026]"
              }`}
            >
              <span className={isActive(link) ? "text-white" : "text-gray-400"}>
                {link.icon}
              </span>
              {link.label}
            </Link>
          ))}
        </nav>

        {/* Sidebar Footer */}
        <div className="px-5 py-4 border-t border-gray-100">
          <p className="text-[11px] text-gray-400 text-center">GEHU Bhimtal College Community</p>
        </div>
      </div>
    </>
  );
}
