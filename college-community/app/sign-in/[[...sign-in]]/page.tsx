import type { Metadata } from "next";
import Image from "next/image";
import { Suspense } from "react";
import { SignIn } from "@clerk/nextjs";

export const metadata: Metadata = {
  title: "Sign In | GEHU Bhimtal College Community",
  description: "Sign in to access the GEHU Bhimtal College Community student portal",
};

export default function SignInPage() {
  return (
    <div className="relative min-h-screen w-full overflow-x-hidden">
      {/* 1. Main Background Image: covers entire screen & centered */}
      <div className="fixed inset-0 -z-20">
        <Image
          src="/college_bg.jpg"
          alt="College Campus"
          fill
          priority
          className="object-cover object-center"
          quality={90}
        />
      </div>

      {/* 2. Gradient Overlay: Top-to-bottom, heavily white at top to transparent below */}
      <div
        className="fixed inset-0 -z-10 bg-gradient-to-b from-white via-white/70 to-transparent"
        aria-hidden="true"
      />

      {/* 3. Responsive Main Content Container */}
      <main className="relative z-10 w-full min-h-screen flex items-center justify-center py-8 sm:py-12 lg:py-16">
        <div className="w-full max-w-7xl mx-auto px-4 sm:px-8 lg:px-16 grid grid-cols-1 lg:grid-cols-2 lg:grid-rows-[auto_1fr] gap-8 lg:gap-x-16 lg:gap-y-6 items-center">
          
          {/* 1st on Mobile, Top of Left Column on Desktop: University Logo */}
          <div className="order-1 lg:order-none lg:col-start-1 lg:row-start-1 flex justify-center lg:justify-start w-full">
            <Image
              src="/college_logo.png"
              alt="Logo"
              width={250}
              height={80}
              priority
              className="h-auto w-auto max-w-[200px] sm:max-w-[230px] lg:max-w-[250px] object-contain"
            />
          </div>

          {/* 2nd on Mobile, Right Column on Desktop: Clerk SignIn Component */}
          <div className="order-2 lg:order-none lg:col-start-2 lg:row-start-1 lg:row-span-2 flex items-center justify-center lg:justify-end w-full lg:self-center">
            <Suspense
              fallback={
                <div className="w-full max-w-md h-[460px] bg-white/95 backdrop-blur-sm shadow-xl border border-gray-100 rounded-2xl flex flex-col items-center justify-center gap-3">
                  <div className="w-8 h-8 rounded-full border-2 border-[#c01026] border-t-transparent animate-spin" />
                  <p className="text-sm text-gray-500 font-medium">Loading sign in...</p>
                </div>
              }
            >
              <SignIn
                appearance={{
                  elements: {
                    rootBox: "w-full flex justify-center",
                    cardBox: "w-full max-w-md shadow-none",
                    card: "bg-white/95 backdrop-blur-sm shadow-xl border border-gray-100 rounded-2xl w-full",
                    headerTitle: "text-gray-900 font-bold text-xl",
                    headerSubtitle: "text-gray-500 text-sm",

                      //footerAction: "hidden",
                      footerAction: { display: "none" },

                    formButtonPrimary:
                      "bg-[#c01026] hover:bg-[#a00d20] text-white font-medium text-sm transition-colors duration-150 shadow-sm",
                    socialButtonsBlockButton:
                      "border border-gray-200 hover:bg-gray-50/80 transition-colors",
                    footerActionLink: "text-[#c01026] hover:text-[#a00d20] font-medium",
                  },
                  variables: {
                    colorPrimary: "#c01026",
                  },
                }}
              />
            </Suspense>
          </div>

          {/* 3rd on Mobile, Bottom of Left Column on Desktop: Welcome Text & Features Block */}
          <div className="order-3 lg:order-none lg:col-start-1 lg:row-start-2 flex flex-col items-center lg:items-start text-center lg:text-left w-full lg:self-start">
            {/* Welcome Heading with dynamic font size (text-2xl/text-3xl on mobile -> text-5xl on desktop) */}
            <h1 className="text-2xl sm:text-3xl lg:text-5xl font-extrabold tracking-tight text-gray-900 leading-tight">
              Welcome to <span className="text-[#c01026]">GEHU</span> Bhimtal{" "}
              <span className="text-[#c01026]">College Community</span>
            </h1>

            {/* Description Subtitle */}
            <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-gray-600 leading-relaxed max-w-lg lg:max-w-xl">
              Access your student portal to stay connected with campus updates, view your daily
              academic timetable, participate in club activities, and find departmental resources all
              in one unified platform.
            </p>

            {/* Campus Feature Highlights */}
            <div className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full max-w-lg lg:max-w-xl">
              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/70 backdrop-blur-xs border border-gray-100 shadow-xs text-left">
                <div className="w-8 h-8 rounded-lg bg-[#c01026]/10 flex items-center justify-center shrink-0">
                  <svg
                    className="w-4 h-4 text-[#c01026]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Academic Hub</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Timetables, syllabus & notes</p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3.5 rounded-xl bg-white/70 backdrop-blur-xs border border-gray-100 shadow-xs text-left">
                <div className="w-8 h-8 rounded-lg bg-[#c01026]/10 flex items-center justify-center shrink-0">
                  <svg
                    className="w-4 h-4 text-[#c01026]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                    />
                  </svg>
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-gray-900">Campus Clubs</h2>
                  <p className="text-xs text-gray-500 mt-0.5">Events & student communities</p>
                </div>
              </div>
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
