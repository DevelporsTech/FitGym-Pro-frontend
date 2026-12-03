
import React from 'react'

function DashboardSkeleton() {

  return (
    <div
      role="status"
      aria-label="Loading dashboard"
      className="p-6 space-y-6 animate-pulse"
    >

      <div className="h-8 w-48 bg-gray-800 rounded-lg" />

      <div className="h-4 w-64 max-w-full bg-gray-800 rounded" />

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

        {Array.from({ length: 4 }).map((_, index) => (

          <div
            key={index}
            className="bg-[#111418] border border-gray-800 rounded-xl p-5"
          >

            <div className="w-12 h-12 bg-gray-800 rounded-lg" />

            <div className="h-4 w-24 bg-gray-800 rounded mt-5" />

            <div className="h-8 w-32 bg-gray-800 rounded mt-3" />

          </div>

        ))}

      </div>

      {/* Chart Placeholders */}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

        {Array.from({ length: 2 }).map((_, index) => (

          <div
            key={index}
            className="bg-[#111418] border border-gray-800 rounded-xl p-5"
          >

            <div className="h-6 w-40 bg-gray-800 rounded mb-5" />

            <div className="h-64 bg-gray-800 rounded-lg" />

          </div>

        ))}

      </div>

      {/* Table Placeholder */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl p-5 space-y-4">

        <div className="h-6 w-40 bg-gray-800 rounded mb-6" />

        {Array.from({ length: 5 }).map((_, index) => (

          <div
            key={index}
            className="h-12 bg-gray-800 rounded-lg"
          />

        ))}

      </div>

    </div>
  )
}

export default DashboardSkeleton
