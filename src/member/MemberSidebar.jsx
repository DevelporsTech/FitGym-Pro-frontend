
import React, { useEffect } from 'react'

import {
  Dumbbell,
  LayoutDashboard,
  CreditCard,
  CalendarCheck,
  Wallet,
  Users,
  MessageSquare,
  UserRound,
  LogOut,
  X
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useAuth } from '../context/AuthContext'
import { useGymData } from '../context/GymDataContext'
import useMemberData from '../context/useMemberData'

function MemberSidebar({
  activePage,
  setActivePage,
  setPage,
  isOpen,
  setIsOpen
}) {

  const { settings } = useGym()

  const { user, membership, logout } = useAuth()

  const { getMemberComplaints } = useGymData()

  const {
    member,
    memberPayments,
    membershipStatus,
    daysRemaining
  } = useMemberData()

  const primaryColor = settings.primaryColor

  // ==============================
  // REAL MEMBER INFORMATION
  // ==============================

  const memberName = user?.name || 'Member'

  const memberEmail = user?.email || ''

  const memberInitial =
    memberName.charAt(0).toUpperCase()

  const currentStatus =
    membershipStatus ||
    membership?.status ||
    'Pending'

  // ==============================
  // PENDING PAYMENTS
  // ==============================

  const pendingPayments = memberPayments.filter(
    payment => payment.status === 'Pending'
  ).length

  // ==============================
  // OPEN COMPLAINTS
  // ==============================

  const complaints = member
    ? getMemberComplaints(member.id)
    : []

  const pendingComplaints = complaints.filter(
    complaint =>
      complaint.status === 'Pending' ||
      complaint.status === 'In Progress'
  ).length

  // ==============================
  // MEMBERSHIP ALERT
  // ==============================

  const membershipAlert =
    currentStatus === 'Pending' ||
    currentStatus === 'Expired' ||
    (
      currentStatus === 'Active' &&
      Number.isFinite(daysRemaining) &&
      daysRemaining <= 7
    )

  // ==============================
  // NAVIGATION MENU
  // ==============================

  const menuItems = [
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: LayoutDashboard
    },
    {
      id: 'membership',
      label: 'My Membership',
      icon: CreditCard,
      alert: membershipAlert
    },
    {
      id: 'attendance',
      label: 'Attendance',
      icon: CalendarCheck
    },
    {
      id: 'payments',
      label: 'Payments',
      icon: Wallet,
      count: pendingPayments,
      badgeColor: 'bg-yellow-500'
    },
    {
      id: 'trainers',
      label: 'Trainers',
      icon: Users
    },
    {
      id: 'complaints',
      label: 'Complaints',
      icon: MessageSquare,
      count: pendingComplaints,
      badgeColor: 'bg-blue-500'
    },
    {
      id: 'profile',
      label: 'My Profile',
      icon: UserRound
    }
  ]

  // ==============================
  // CLOSE SIDEBAR WITH ESCAPE
  // ==============================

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

  // ==============================
  // HANDLE NAVIGATION
  // ==============================

  function handleNavigation(page) {

    setActivePage(page)

    setIsOpen(false)

    window.scrollTo(0, 0)

  }

  // ==============================
  // REAL LOGOUT
  // ==============================

  function handleLogout() {

    setIsOpen(false)

    logout()

    setPage('login')

    window.scrollTo(0, 0)

  }

  function formatCount(count) {

    return count > 99 ? '99+' : count

  }

  // ==============================
  // PROTECT MEMBER SIDEBAR
  // ==============================

  if (user?.role !== 'member') return null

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
          isOpen
            ? 'translate-x-0'
            : '-translate-x-full'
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

              <h2 className="font-bold text-lg truncate">

                {settings.gymName}

              </h2>

              <p className="text-gray-400 text-xs">

                Member Portal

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
          aria-label="Member navigation"
          className="flex-1 min-h-0 overflow-y-auto px-4 py-6 space-y-2"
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
              onClick={() =>
                handleNavigation(item.id)
              }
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

              {/* Membership Alert */}

              {item.alert && (

                <span
                  title="Membership requires attention"
                  aria-label="Membership requires attention"
                  className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                    currentStatus === 'Expired'
                      ? 'bg-red-400'
                      : 'bg-yellow-400'
                  }`}
                />

              )}

              {/* Dynamic Count */}

              {item.count > 0 && (

                <span
                  title={`${item.count} open items`}
                  aria-label={`${item.count} open items`}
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

        {/* Real Member Account */}

        <div className="px-4 py-4 border-t border-gray-800 shrink-0">

          <button
            type="button"
            onClick={() =>
              handleNavigation('profile')
            }
            className="w-full flex items-center gap-3 px-2 text-left cursor-pointer"
          >

            <div
              className="w-10 h-10 rounded-full flex items-center justify-center font-bold shrink-0"
              style={{
                backgroundColor: `${primaryColor}20`,
                color: primaryColor
              }}
            >

              {memberInitial}

            </div>

            <div className="min-w-0">

              <p className="font-semibold text-sm truncate">

                {memberName}

              </p>

              <p className="text-gray-500 text-xs truncate">

                {memberEmail}

              </p>

              {user.isVerified && (

                <p className="text-green-400 text-[10px] mt-1">

                  ✓ Verified Member

                </p>

              )}

            </div>

          </button>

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

export default MemberSidebar