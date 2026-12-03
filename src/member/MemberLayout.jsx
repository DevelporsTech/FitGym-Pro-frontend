
import React, { useState } from 'react'

import {
  Menu,
  UserRound,
  ChevronDown,
  LogOut
} from 'lucide-react'

import MemberSidebar from './MemberSidebar'
import MemberDashboard from './MemberDashboard'
import RealMemberProfile from './RealMemberProfile'

import NotificationBell from '../components/NotificationBell'

import { useGym } from '../context/GymContext'
import { useAuth } from '../context/AuthContext'

import {
  useMemberNotifications
} from '../context/useNotifications'

function MemberLayout({ setPage }) {

  const { settings } = useGym()

  // Real Logged-in Member

  const { user, membership, logout } = useAuth()

  // Real Member Notifications

  const notifications = useMemberNotifications()

  const primaryColor = settings.primaryColor

  const [activePage, setActivePage] = useState('dashboard')

  const [isOpen, setIsOpen] = useState(false)

  const [showProfile, setShowProfile] = useState(false)

  // Page Titles

  const pageTitles = {
    dashboard: 'Dashboard',
    membership: 'My Membership',
    attendance: 'My Attendance',
    payments: 'My Payments',
    trainers: 'Our Trainers',
    complaints: 'My Complaints',
    profile: 'My Profile'
  }

  // Real Member Information

  const memberName = user?.name || 'Member'

  const memberEmail = user?.email || ''

  const memberPlan = membership?.plan?.name || 'Gym Member'

  const memberInitial = memberName.charAt(0).toUpperCase()

  // Real Logout

  function handleLogout() {

    setShowProfile(false)

    logout()

    setPage('login')

    window.scrollTo(0, 0)

  }

  // Handle Page Navigation

  function handlePageChange(page) {

    if (!Object.prototype.hasOwnProperty.call(pageTitles, page)) {
      return
    }

    setActivePage(page)

    setShowProfile(false)

    setIsOpen(false)

    window.scrollTo(0, 0)

  }

  // Open Profile

  function openProfile() {

    handlePageChange('profile')

  }

  // Protect Member Dashboard

  if (!user || user.role !== 'member') {

    return (

      <div className="min-h-screen bg-[#090b0e] text-white flex items-center justify-center">

        <div className="text-center">

          <h2 className="text-2xl font-bold">

            Please Login

          </h2>

          <p className="text-gray-400 mt-3">

            Login to access your member dashboard.

          </p>

          <button
            type="button"
            onClick={() => setPage('login')}
            className="px-6 py-3 rounded-lg mt-5 font-semibold cursor-pointer"
            style={{
              backgroundColor: primaryColor
            }}
          >

            Go to Login

          </button>

        </div>

      </div>

    )

  }

  return (

    <div className="min-h-screen bg-[#090b0e] text-white">

      {/* Member Sidebar */}

      <MemberSidebar
        activePage={activePage}
        setActivePage={handlePageChange}
        setPage={setPage}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
      />

      {/* Main Layout */}

      <div className="lg:ml-64 min-h-screen min-w-0 flex flex-col">

        {/* Header */}

        <header className="sticky top-0 z-30 h-20 bg-[#111418] border-b border-gray-800 flex items-center justify-between px-4 md:px-6 gap-3">

          {/* Left Side */}

          <div className="flex items-center gap-3 min-w-0">

            <button
              type="button"
              aria-label="Open sidebar"
              onClick={() => setIsOpen(true)}
              className="lg:hidden text-gray-300 hover:text-white cursor-pointer"
            >

              <Menu size={26} />

            </button>

            <div className="min-w-0">

              <h1 className="text-lg md:text-xl font-bold truncate">

                {pageTitles[activePage] || 'Dashboard'}

              </h1>

              <p className="text-gray-400 text-xs md:text-sm truncate">

                {settings.gymName} Member Portal

              </p>

            </div>

          </div>

          {/* Right Side */}

          <div className="flex items-center gap-3 md:gap-5">

            {/* Real Member Notifications */}

            <NotificationBell
              notifications={
                Array.isArray(notifications)
                  ? notifications
                  : []
              }
              setActivePage={handlePageChange}
            />

            {/* Profile Dropdown */}

            <div className="relative">

              <button
                type="button"
                aria-label="Open profile menu"
                aria-expanded={showProfile}
                onClick={() =>
                  setShowProfile(previous => !previous)
                }
                className="flex items-center gap-3 cursor-pointer"
              >

                {/* Profile Avatar */}

                <div
                  className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg shrink-0"
                  style={{
                    backgroundColor: `${primaryColor}20`,
                    color: primaryColor
                  }}
                >

                  {memberInitial}

                </div>

                {/* Real Member Name */}

                <div className="hidden sm:block text-left max-w-40">

                  <p className="text-sm font-semibold truncate">

                    {memberName}

                  </p>

                  <p className="text-gray-400 text-xs truncate">

                    {memberPlan}

                  </p>

                </div>

                <ChevronDown
                  size={17}
                  className={`text-gray-400 transition ${
                    showProfile ? 'rotate-180' : ''
                  }`}
                />

              </button>

              {showProfile && (

                <>

                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowProfile(false)}
                  />

                  <div className="absolute right-0 top-14 w-64 bg-[#111418] border border-gray-800 rounded-xl shadow-xl z-50 overflow-hidden">

                    {/* Real Member Details */}

                    <div className="p-4 border-b border-gray-800">

                      <h3 className="font-bold wrap-break-word">

                        {memberName}

                      </h3>

                      <p className="text-gray-400 text-sm mt-1 break-all">

                        {memberEmail}

                      </p>

                      <span
                        className="inline-block px-3 py-1 rounded-full text-xs mt-3"
                        style={{
                          backgroundColor: `${primaryColor}20`,
                          color: primaryColor
                        }}
                      >

                        {memberPlan}

                      </span>

                      {/* Membership Status */}

                      {membership?.status && (

                        <p className="text-gray-400 text-xs mt-3">

                          Membership: {membership.status}

                        </p>

                      )}

                      {/* Email Verification Status */}

                      {user.isVerified && (

                        <p className="text-green-400 text-xs mt-3">

                          ✓ Email Verified

                        </p>

                      )}

                    </div>

                    <div className="p-2">

                      {/* My Profile */}

                      <button
                        type="button"
                        onClick={openProfile}
                        className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-gray-300 hover:bg-white/5 cursor-pointer"
                      >

                        <UserRound size={18} />

                        My Profile

                      </button>

                      {/* Logout */}

                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"
                      >

                        <LogOut size={18} />

                        Logout

                      </button>

                    </div>

                  </div>

                </>

              )}

            </div>

          </div>

        </header>

        {/* Dashboard Content */}

        <main className="flex-1 min-w-0">

          {activePage === 'profile' ? (

            <div className="p-4 md:p-6">

              <RealMemberProfile />

            </div>

          ) : (

            <MemberDashboard
              activePage={activePage}
              setActivePage={handlePageChange}
            />

          )}

        </main>

        {/* Footer */}

        <footer className="border-t border-gray-800 px-6 py-5 text-center text-gray-500 text-sm">

          <p>

            © {new Date().getFullYear()} {settings.gymName}.
            All rights reserved.

          </p>

          <p className="mt-1">

            Powered by FitGym Pro

          </p>

        </footer>

      </div>

    </div>

  )

}

export default MemberLayout
