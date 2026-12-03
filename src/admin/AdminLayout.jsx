
import React, {
  useState,
  lazy,
  Suspense
} from 'react'

import {
  ShieldAlert,
  LogIn,
  LoaderCircle
} from 'lucide-react'

// Immediate Components

import Sidebar from './Sidebar'
import AdminHeader from './AdminHeader'

// Context Providers

import { useGym } from '../context/GymContext'
import { useAuth } from '../context/AuthContext'
import { useGymData } from '../context/GymDataContext'

// Lazy Loaded Admin Pages

const Dashboard = lazy(() =>
  import('./Dashboard')
)

const Members = lazy(() =>
  import('./Members')
)

const Payments = lazy(() =>
  import('./Payments')
)

const Attendance = lazy(() =>
  import('./Attendance')
)

const PlansManagement = lazy(() =>
  import('./PlansManagement')
)

const TrainersManagement = lazy(() =>
  import('./TrainersManagement')
)

// Gallery Management

const GalleryManagement = lazy(() =>
  import('./GalleryManagement')
)

const Reports = lazy(() =>
  import('./Reports')
)

const Settings = lazy(() =>
  import('./Settings')
)

const Complaints = lazy(() =>
  import('./Complaints')
)

// ==============================
// ADMIN PAGE LOADER
// ==============================

function AdminPageLoader() {

  const { settings } = useGym()

  return (

    <div
      role="status"
      className="min-h-[60vh] flex flex-col items-center justify-center gap-4"
    >

      <LoaderCircle
        size={42}
        className="animate-spin"
        style={{
          color: settings.primaryColor
        }}
      />

      <h3 className="text-lg font-semibold text-white">

        Loading Page

      </h3>

      <p className="text-gray-400 text-sm">

        Please wait a moment...

      </p>

    </div>

  )

}

// ==============================
// ADMIN LAYOUT
// ==============================

function AdminLayout({ setPage }) {

  const { settings } = useGym()

  const { user, logout } = useAuth()

  const {
    members,
    payments,
    attendance,
    plans,
    trainers,
    approvePayment
  } = useGymData()

  const primaryColor = settings.primaryColor

  const [activePage, setActivePage] =
    useState('dashboard')

  const [isOpen, setIsOpen] =
    useState(false)

  // Valid Admin Pages

  const validPages = [
    'dashboard',
    'members',
    'payments',
    'attendance',
    'plans',
    'trainers',
    'gallery',
    'complaints',
    'reports',
    'settings'
  ]

  // Centralized Navigation

  function handleNavigation(page) {

    if (!validPages.includes(page)) return

    setActivePage(page)

    setIsOpen(false)

    window.scrollTo(0, 0)

  }

  // Return to Login

  function goToLogin() {

    logout()

    setPage('login')

    window.scrollTo(0, 0)

  }

  // Admin Authentication Protection

  if (!user || user.role !== 'admin') {

    return (

      <div className="min-h-screen bg-[#090b0e] text-white flex items-center justify-center p-6">

        <div className="w-full max-w-md bg-[#111418] border border-gray-800 rounded-2xl p-8 text-center">

          <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center mx-auto">

            <ShieldAlert
              size={40}
              className="text-red-400"
            />

          </div>

          <h2 className="text-2xl font-bold mt-6">

            Access Restricted

          </h2>

          <p className="text-gray-400 text-sm leading-relaxed mt-3">

            You must log in with an administrator
            account to access the gym management panel.

          </p>

          <button
            type="button"
            onClick={goToLogin}
            className="w-full flex items-center justify-center gap-2 px-6 py-3 rounded-xl font-semibold mt-6 cursor-pointer hover:opacity-90 transition"
            style={{
              backgroundColor: primaryColor
            }}
          >

            <LogIn size={20} />

            Go to Login

          </button>

        </div>

      </div>

    )

  }

  // ==============================
  // LAZY PAGE RENDERING
  // ==============================

  function renderPage() {

    switch (activePage) {

      case 'dashboard':

        return (

          <Dashboard
            members={members}
            payments={payments}
            attendance={attendance}
            plans={plans}
            trainers={trainers}
            setActivePage={handleNavigation}
          />

        )

      case 'members':

        return (

          <Members
            members={members}
            plans={plans}
          />

        )

      case 'payments':

        return (

          <Payments
            members={members}
            payments={payments}
            plans={plans}
            approvePayment={approvePayment}
          />

        )

      case 'attendance':

        return (

          <Attendance
            members={members}
            attendance={attendance}
          />

        )

      case 'plans':

        return (

          <PlansManagement
            plans={plans}
            members={members}
          />

        )

      case 'trainers':

        return (

          <TrainersManagement
            trainers={trainers}
          />

        )

      // Gallery Management Page

      case 'gallery':

        return <GalleryManagement />

      case 'complaints':

        return <Complaints />

      case 'reports':

        return (

          <Reports
            members={members}
            payments={payments}
            attendance={attendance}
            plans={plans}
          />

        )

      case 'settings':

        return <Settings />

      default:

        return (

          <Dashboard
            members={members}
            payments={payments}
            attendance={attendance}
            plans={plans}
            trainers={trainers}
            setActivePage={handleNavigation}
          />

        )

    }

  }

  // ==============================
  // ADMIN INTERFACE
  // ==============================

  return (

    <div className="min-h-screen bg-[#090b0e] text-white">

      {/* Admin Sidebar */}

      <Sidebar
        activePage={activePage}
        setActivePage={handleNavigation}
        setPage={setPage}
        isOpen={isOpen}
        setIsOpen={setIsOpen}
      />

      {/* Main Layout */}

      <div className="lg:ml-64 min-h-screen min-w-0 flex flex-col">

        {/* Admin Header */}

        <AdminHeader
          activePage={activePage}
          setActivePage={handleNavigation}
          setIsOpen={setIsOpen}
          setPage={setPage}
        />

        {/* Lazy Loaded Content */}

        <main className="flex-1 p-4 md:p-6 min-w-0">

          <Suspense
            key={activePage}
            fallback={<AdminPageLoader />}
          >

            {renderPage()}

          </Suspense>

        </main>

        {/* Admin Footer */}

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

export default AdminLayout
