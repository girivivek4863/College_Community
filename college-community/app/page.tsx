import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
export const instant = false;

export default async function Home() {
  const { userId } = await auth();
  if (userId) redirect("/dashboard");

  return (
    <div className="min-h-screen flex flex-col bg-white">
      {/* ── Nav ─────────────────────────────────────────────────────────────── */}
      <header className="border-b border-gray-100 bg-white/95 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Image
              src="/college_logo.png"
              alt="GEHU Bhimtal College Logo"
              width={44}
              height={44}
              priority
              className="rounded-md"
            />
            <span className="font-semibold text-gray-800 text-sm sm:text-base leading-tight">
              GEHU<br className="sm:hidden" />
              <span className="hidden sm:inline"> </span>Community
            </span>
          </div>
          <div className="flex items-center gap-2 sm:gap-3">
            <Link
              href="/sign-in"
              className="text-sm font-medium text-gray-600 hover:text-[#c01026] transition-colors px-3 py-1.5 rounded-md hover:bg-red-50"
            >
              Student Login
            </Link>
            <Link
              href="/sign-up"
              className="text-sm font-semibold text-white px-4 py-2 rounded-md bg-[#c01026] hover:bg-[#a00e20] transition-colors shadow-sm"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      {/* ── Hero ────────────────────────────────────────────────────────────── */}
      <main className="flex-1">
        <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-16 pb-20 text-center">
          <div className="inline-flex items-center gap-2 bg-red-50 text-[#c01026] text-xs font-semibold px-3 py-1.5 rounded-full mb-6 border border-red-100">
            🎓 Made by GEHU Bhimtal Students, for GEHU Bhimtal Students
          </div>

          <h1 className="text-3xl sm:text-4xl md:text-5xl font-extrabold text-gray-900 leading-tight mb-5 max-w-3xl mx-auto">
            Your all-in-one hub for{" "}
            <span className="text-[#c01026]">GEHU Bhimtal</span> student life
          </h1>

          <p className="text-base sm:text-lg text-gray-500 max-w-2xl mx-auto mb-10 leading-relaxed">
            One place for Notes &amp; PYQs, your Daily Timetable, Campus Clubs,
            Lost &amp; Found, and more — built specifically for the{" "}
            <strong className="text-gray-700">GEHU Bhimtal Student Community</strong>.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link
              href="/sign-in"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg bg-[#c01026] text-white font-semibold text-base hover:bg-[#a00e20] transition-colors shadow-md"
            >
              Student Login
            </Link>
            <Link
              href="/sign-up"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg border-2 border-[#c01026] text-[#c01026] font-semibold text-base hover:bg-red-50 transition-colors"
            >
              Create Account
            </Link>
          </div>
        </section>

        {/* ── Feature Cards ───────────────────────────────────────────────────── */}
        <section
          aria-labelledby="features-heading"
          className="bg-gray-50 border-y border-gray-100"
        >
          <div className="max-w-6xl mx-auto px-4 sm:px-6 py-16">
            <h2
              id="features-heading"
              className="text-2xl sm:text-3xl font-bold text-gray-900 text-center mb-3"
            >
              Everything a GEHU student needs
            </h2>
            <p className="text-gray-500 text-center mb-10 max-w-xl mx-auto">
              Stop hunting across WhatsApp groups and random drives. It's all
              right here.
            </p>

            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f) => (
                <article
                  key={f.title}
                  className="bg-white rounded-xl border border-gray-100 p-6 shadow-sm hover:shadow-md transition-shadow"
                >
                  <div
                    className="text-3xl mb-4"
                    role="img"
                    aria-label={f.title}
                  >
                    {f.emoji}
                  </div>
                  <h3 className="text-base font-semibold text-gray-900 mb-1">
                    {f.title}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {f.description}
                  </p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* ── CTA ─────────────────────────────────────────────────────────────── */}
        <section className="max-w-6xl mx-auto px-4 sm:px-6 py-16 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-4">
            Join your batch on GEHU Community
          </h2>
          <p className="text-gray-500 mb-8 max-w-lg mx-auto">
            Sign up with your college details and get instant access to your
            semester's notes, PYQs, and timetable.
          </p>
          <Link
            href="/sign-up"
            className="inline-flex items-center justify-center px-8 py-3 rounded-lg bg-[#c01026] text-white font-semibold text-base hover:bg-[#a00e20] transition-colors shadow-md"
          >
            Get Started — It's Free
          </Link>
        </section>
      </main>

      {/* ── Footer ──────────────────────────────────────────────────────────── */}
      <footer className="border-t border-gray-100 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <Image
              src="/college_logo.png"
              alt="GEHU Logo"
              width={24}
              height={24}
              className="rounded opacity-60"
            />
            <span>GEHU Community</span>
          </div>
          <p className="text-center text-xs">
            Unofficial student-run community platform for GEHU students.
          </p>
          <div className="flex gap-4">
            <Link href="/sign-in" className="hover:text-gray-600 transition-colors">
              Login
            </Link>
            <Link href="/sign-up" className="hover:text-gray-600 transition-colors">
              Sign Up
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}

// ── Feature data ──────────────────────────────────────────────────────────────
const features = [
  {
    emoji: "📚",
    title: "Notes & PYQs (Mid & End Sem)",
    description:
      "Access subject-wise notes and previous year question papers for both mid-semester and end-semester exams, organised by branch and semester.",
  },
  {
    emoji: "🗓️",
    title: "Daily Timetable",
    description:
      "View your personalised daily class timetable at a glance — no more confusion about which room or which period.",
  },
  {
    emoji: "🎭",
    title: "Campus Clubs",
    description:
      "Discover and join technical, cultural, and sports clubs active on the GEHU Bhimtal campus.",
  },
  {
    emoji: "🔍",
    title: "Lost & Found",
    description:
      "Report lost items or browse found items on campus. Reconnect with your belongings quickly within the community.",
  },
  {
    emoji: "📢",
    title: "Campus Announcements",
    description:
      "Stay updated with official notices, event reminders, and important deadlines shared by the community admins.",
  },
  {
    emoji: "💬",
    title: "Student Community",
    description:
      "Chat, collaborate, and stay connected with fellow students across branches and batches at GEHU Bhimtal.",
  },
];
