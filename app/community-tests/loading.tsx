import React from "react";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export default function CommunityTestsLoading() {
  return (
    <>
      <Navbar />

      <main className="min-h-[75vh] bg-[var(--color-bg-white)]">
        <section
          id="community-tests"
          className="py-12 sm:py-16 lg:py-20 bg-[var(--color-bg-slate)]"
        >
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Header Skeleton */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8 pb-6 border-b border-[rgba(11,47,100,0.08)]">
              <div>
                <div className="w-80 sm:w-96 h-8 rounded-xl bg-slate-200 animate-pulse mb-2" />
                <div className="w-64 sm:w-80 h-4 rounded-md bg-slate-100 animate-pulse" />
              </div>
              <div className="w-full md:w-80 h-10 rounded-xl bg-slate-200/60 animate-pulse" />
            </div>

            {/* Search Bar Skeleton */}
            <div className="mb-8">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="w-full max-w-lg h-10 rounded-xl bg-white border border-slate-200 animate-pulse" />
                <div className="w-48 h-4 rounded-md bg-slate-200 animate-pulse" />
              </div>
            </div>

            {/* Folders Section Skeleton */}
            <div className="mb-10">
              <div className="flex items-center justify-between gap-3 mb-4 pb-2 border-b border-slate-200/60">
                <div>
                  <div className="w-48 h-5 rounded-md bg-slate-200 animate-pulse mb-1.5" />
                  <div className="w-64 h-3.5 rounded-md bg-slate-100 animate-pulse" />
                </div>
              </div>

              <div className="flex gap-4 overflow-hidden">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="folder-slider-item flex">
                    <div className="w-full min-h-[185px] h-full p-6 rounded-2xl border bg-white border-slate-200/80 shadow-xs flex flex-col justify-between animate-pulse">
                      <div>
                        <div className="h-4 w-32 rounded-md bg-slate-200 mb-3" />
                        <div className="h-5 w-3/4 rounded-md bg-slate-200 mb-2" />
                        <div className="h-3.5 w-full rounded-md bg-slate-100 mb-1.5" />
                        <div className="h-3.5 w-4/5 rounded-md bg-slate-100" />
                      </div>
                      <div className="pt-4 mt-4 border-t border-slate-100 flex items-center justify-between gap-2">
                        <div className="h-4 w-20 rounded-md bg-slate-200" />
                        <div className="h-4 w-16 rounded-md bg-slate-200" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Test Library Section Header Skeleton */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-3 border-b border-slate-200/60">
              <div>
                <div className="w-56 h-5 rounded-md bg-slate-200 animate-pulse mb-1.5" />
                <div className="w-72 h-3.5 rounded-md bg-slate-100 animate-pulse" />
              </div>
              <div className="flex items-center gap-2">
                <div className="w-20 h-7 rounded-full bg-slate-200 animate-pulse" />
                <div className="w-24 h-7 rounded-full bg-slate-100 animate-pulse" />
                <div className="w-20 h-7 rounded-full bg-slate-100 animate-pulse" />
              </div>
            </div>

            {/* Test Cards Grid Skeleton: 3-column grid matching TestGrid */}
            <div className="space-y-6 mb-16">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[1, 2, 3, 4, 5, 6].map((idx) => (
                  <div
                    key={idx}
                    className="bg-white rounded-2xl p-6 border border-slate-200/80 shadow-xs flex flex-col justify-between min-h-[185px] animate-pulse"
                  >
                    <div>
                      <div className="h-3.5 w-28 rounded-md bg-slate-200 mb-2.5" />
                      <div className="h-5 w-4/5 rounded-md bg-slate-200 mb-2" />
                      <div className="h-4 w-full rounded-md bg-slate-100 mb-1" />
                      <div className="h-4 w-2/3 rounded-md bg-slate-100" />
                    </div>

                    <div className="pt-4 mt-5 border-t border-slate-100 flex items-center justify-between gap-2">
                      <div className="h-4 w-24 rounded-md bg-slate-200" />
                      <div className="h-4 w-16 rounded-md bg-slate-200" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
