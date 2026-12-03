
import React, { useEffect } from 'react'

import {
  Dumbbell,
  LayoutDashboard,
  Users,
  Wallet,
  CalendarCheck,
  ClipboardList,
  UserCheck,
  Images,
  MessageSquare,
  BarChart3,
  Settings,
  LogOut,
  X
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useGymData } from '../context/GymDataContext'
import { useAuth } from '../context/AuthContext'

function Sidebar({
  activePage,
  setActivePage,
  setPage,
  isOpen,
  setIsOpen
}) {

  const { settings } = useGym()

  const { user, logout } = useAuth()

  const {
    members,
    payments,
    complaints
  } = useGymData()

  const primaryColor = settings.primaryColor

  // Pending Memberships

  const pendingMembers = members.filter(
    member => member.status === 'Pending'
  ).length

  // Pending Payments

  const pendingPayments = payments.filter(
    payment => payment.status === 'Pending'
  ).length

  // Pending Complaints

  const pendingComplaints = complaints.filter(
    complaint => complaint.status === 'Pending'
  ).length

  // Navigation Menu

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard
    },
    {
      id: 'members',
      label: 'Members',
      icon: Users,
      count: pendingMembers,
      badgeColor: 'bg-blue-500'
    },
    {
      id: 'payments',
      label: 'Payments',
      icon: Wallet,
      count: pendingPayments,
      badgeColor: 'bg-yellow-500'
    },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: CalendarCheck
    },
    {
      id: 'plans',
      label: 'Membership Plans',
      icon: ClipboardList
    },
    {
      id: 'trainers',
      label: 'Trainers',
      icon: UserCheck
    },

    // Gallery Management

    {
      id: 'gallery',
      label: 'Gallery Management',
      icon: Images
    },

    {
      id: 'complaints',
      label: 'Complaints',
      icon: MessageSquare,
      count: pendingComplaints,
      badgeColor: 'bg-red-500'
    },
    {
      id: 'reports',
      label: 'Reports',
      icon: BarChart3
    },
    {
      id: 'settings',
      label: 'Settings',
      icon: Settings
    }
  ]

  // Close Sidebar With Escape Key

  useEffect(() => {

    function handleKeyDown(e) {

      if (e.key === 'Escape') {

        setIsOpen(false)

      }

    }

    if (isOpen) {

      document.addEventListener(
        'keydown',
        handleKeyDown
      )

    }

    return () => {

      document.removeEventListener(
        'keydown',
        handleKeyDown
      )

    }

  }, [isOpen, setIsOpen])

  // Handle Navigation

  function handleNavigation(page) {

    setActivePage(page)

    setIsOpen(false)

    window.scrollTo(0, 0)

  }

  // Real Logout

  function handleLogout() {

    setIsOpen(false)

    logout()

    setPage('login')

    window.scrollTo(0, 0)

  }

  // Format Badge Count

  function formatCount(count) {

    return count > 99 ? '99+' : count

  }

  // Protect Admin Sidebar

  if (user?.role !== 'admin') return null

  return (

    <>

      {/* Mobile Overlay */}

      {isOpen && (

        <div
          className="fixed inset-0 bg-black/70 z-40 lg:hidden"
          onClick={() => setIsOpen(false)}
        />

      )}

      {/* Sidebar */}

      <aside
        className={`fixed top-0 left-0 h-dvh w-64 bg-[#111418] border-r border-gray-800 z-50 flex flex-col transition-transform duration-300 lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >

        {/* Gym Branding */}

        <div className="h-20 shrink-0 flex items-center justify-between px-5 border-b border-gray-800">

          <div className="flex items-center gap-3 min-w-0">

            {settings.logo ? (

              <img
                src={settings.logo}
                alt={`${settings.gymName} Logo`}
                className="w-11 h-11 object-contain shrink-0"
              />

            ) : (

              <Dumbbell
                size={32}
                className="shrink-0"
                style={{ color: primaryColor }}
              />

            )}

            <div className="min-w-0">

              <h2 className="text-lg font-bold truncate">

                {settings.gymName}

              </h2>

              <p className="text-gray-400 text-xs">

                Admin Panel

              </p>

            </div>

          </div>

          <button
            type="button"
            aria-label="Close sidebar"
            onClick={() => setIsOpen(false)}
            className="lg:hidden text-gray-400 hover:text-white cursor-pointer"
          >

            <X size={23} />

          </button>

        </div>

        {/* Navigation Menu */}

        <nav
          aria-label="Administrator navigation"
          className="flex-1 overflow-y-auto px-4 py-6 space-y-2"
        >

          <p className="text-gray-500 text-xs font-semibold tracking-wider px-3 mb-4">

            MAIN MENU

          </p>

          {menuItems.map(item => (

            <button
              key={item.id}
              type="button"
              aria-current={
                activePage === item.id
                  ? 'page'
                  : undefined
              }
              onClick={() => handleNavigation(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition cursor-pointer ${
                activePage === item.id
                  ? 'text-white'
                  : 'text-gray-400 hover:bg-white/5 hover:text-white'
              }`}
              style={{
                backgroundColor:
                  activePage === item.id
                    ? primaryColor
                    : undefined
              }}
            >

              {/* Menu Icon */}

              <item.icon
                size={21}
                className="shrink-0"
              />

              {/* Menu Label */}

              <span className="flex-1 text-left">

                {item.label}

              </span>

              {/* Dynamic Pending Count */}

              {item.count > 0 && (

                <span
                  title={`${item.count} pending`}
                  aria-label={`${item.count} pending`}
                  className={`${
                    activePage === item.id
                      ? 'bg-black/25'
                      : item.badgeColor
                  } ${
                    item.id === 'payments' &&
                    activePage !== item.id
                      ? 'text-black'
                      : 'text-white'
                  } text-xs font-bold min-w-6 h-6 px-1.5 rounded-full flex items-center justify-center shrink-0`}
                >

                  {formatCount(item.count)}

                </span>

              )}

            </button>

          ))}

        </nav>

        {/* Administrator Account */}

        <div className="px-4 py-4 border-t border-gray-800">

          <div className="flex items-center gap-3 px-2">

            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0"
              style={{
                backgroundColor: `${primaryColor}20`,
                color: primaryColor
              }}
            >

              {(user.name || 'Admin')
                .charAt(0)
                .toUpperCase()}

            </div>

            <div className="min-w-0">

              <p className="font-semibold text-sm truncate">

                {user.name || 'Administrator'}

              </p>

              <p className="text-gray-500 text-xs truncate">

                {user.email}

              </p>

            </div>

          </div>

        </div>

        {/* Logout */}

        <div className="p-4 border-t border-gray-800 shrink-0">

          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-3 rounded-lg text-red-400 hover:bg-red-500/10 transition cursor-pointer"
          >

            <LogOut size={21} />

            Logout

          </button>

          <p className="text-gray-500 text-xs text-center mt-5">

            Powered by FitGym Pro

          </p>

        </div>

      </aside>

    </>

  )

}

export default Sidebar
