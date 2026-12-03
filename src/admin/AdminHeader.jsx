
import React, { useState } from 'react'

import {
  Menu,
  UserRound,
  ChevronDown,
  Settings,
  LogOut,
  ShieldCheck
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useAuth } from '../context/AuthContext'

import {
  useAdminNotifications
} from '../context/useNotifications'

import NotificationBell from '../components/NotificationBell'

function AdminHeader({
  activePage,
  setActivePage,
  setIsOpen,
  setPage
}) {

  const { settings } = useGym()

  const { user, logout } = useAuth()

  const notifications = useAdminNotifications()

  const primaryColor = settings.primaryColor

  const [showProfile, setShowProfile] = useState(false)

  // Real Administrator Information

  const adminName = user?.name || 'Administrator'

  const adminEmail = user?.email || ''

  const adminInitial = adminName.charAt(0).toUpperCase()

  // Page Titles

  const pageTitles = {
    dashboard: 'Dashboard',
    members: 'Members Management',
    payments: 'Payments Management',
    attendance: 'Attendance Management',
    plans: 'Membership Plans',
    trainers: 'Trainers Management',
    gallery: 'Gallery Management',
    complaints: 'Complaints Management',
    reports: 'Reports & Analytics',
    settings: 'Settings'
  }

  // Real Logout

  function handleLogout() {

    setShowProfile(false)

    logout()

    setPage('login')

    window.scrollTo(0, 0)

  }

  // Open Settings

  function openSettings() {

    setActivePage('settings')

    setShowProfile(false)

    window.scrollTo(0, 0)

  }

  return (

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

            {settings.gymName} Admin Panel

          </p>

        </div>

      </div>

      {/* Right Side */}

      <div className="flex items-center gap-3 md:gap-5">

        {/* Notifications */}

        <NotificationBell
          notifications={
            user?.role === 'admin' &&
            Array.isArray(notifications)
              ? notifications
              : []
          }
          setActivePage={setActivePage}
        />

        {/* Administrator Profile */}

        <div className="relative">

          <button
            type="button"
            aria-label="Open administrator profile"
            aria-expanded={showProfile}
            onClick={() =>
              setShowProfile(previous => !previous)
            }
            className="flex items-center gap-3 cursor-pointer"
          >

            {/* Profile Avatar */}

            <div
              className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-xl shrink-0"
              style={{
                color: primaryColor,
                backgroundColor: `${primaryColor}20`
              }}
            >

              {adminInitial}

            </div>

            {/* Real Admin Name */}

            <div className="hidden sm:block text-left max-w-40">

              <p className="text-sm font-semibold truncate">

                {adminName}

              </p>

              <p className="text-gray-400 text-xs">

                Gym Admin

              </p>

            </div>

            <ChevronDown
              size={17}
              className={`text-gray-400 transition ${
                showProfile ? 'rotate-180' : ''
              }`}
            />

          </button>

          {/* Profile Dropdown */}

          {showProfile && (

            <>

              <div
                className="fixed inset-0 z-40"
                onClick={() => setShowProfile(false)}
              />

              <div className="absolute right-0 top-14 w-72 bg-[#111418] border border-gray-800 rounded-xl shadow-xl z-50 overflow-hidden">

                {/* Account Information */}

                <div className="p-4 border-b border-gray-800">

                  <div className="flex items-center gap-3 mb-4">

                    <div
                      className="w-12 h-12 rounded-full flex items-center justify-center shrink-0"
                      style={{
                        color: primaryColor,
                        backgroundColor: `${primaryColor}20`
                      }}
                    >

                      <UserRound size={26} />

                    </div>

                    <div className="min-w-0">

                      <h3 className="font-bold truncate">

                        {adminName}

                      </h3>

                      <p className="text-gray-400 text-xs mt-1 truncate">

                        {adminEmail}

                      </p>

                    </div>

                  </div>

                  <p className="text-gray-400 text-sm">

                    {settings.gymName}

                  </p>

                  <div className="flex flex-wrap gap-2 mt-3">

                    <span
                      className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs"
                      style={{
                        color: primaryColor,
                        backgroundColor: `${primaryColor}20`
                      }}
                    >

                      <ShieldCheck size={14} />

                      Admin Account

                    </span>

                    {user?.isVerified && (

                      <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs bg-green-500/10 text-green-400">

                        <ShieldCheck size={14} />

                        Verified

                      </span>

                    )}

                  </div>

                </div>

                {/* Profile Actions */}

                <div className="p-2">

                  <button
                    type="button"
                    onClick={openSettings}
                    className="w-full flex items-center gap-3 px-3 py-3 rounded-lg text-gray-300 hover:bg-white/5 cursor-pointer"
                  >

                    <Settings size={18} />

                    Gym Settings

                  </button>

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

  )

}

export default AdminHeader
