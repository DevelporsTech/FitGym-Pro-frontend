import React, {
  useState,
  lazy,
  Suspense
} from 'react'

import { LoaderCircle } from 'lucide-react'

// Context

import { useAuth } from './context/AuthContext'
import { useGym } from './context/GymContext'

// Public Website Components

import Navbar from './components/Navbar'
import Hero from './components/Hero'
import Features from './components/Features'
import Plans from './components/Plans'
import Trainers from './components/Trainers'
import Gallery from './components/Gallery'
import Contact from './components/Contact'
import Footer from './components/Footer'

// Lazy Loaded Authentication Components

const Login = lazy(() =>
  import('./components/Login')
)

const Register = lazy(() =>
  import('./components/Register')
)

const ForgotPassword = lazy(() =>
  import('./components/ForgotPassword')
)

// Lazy Loaded Dashboard Layouts

const AdminLayout = lazy(() =>
  import('./admin/AdminLayout')
)

const MemberLayout = lazy(() =>
  import('./member/MemberLayout')
)

// ==============================
// LOADING SCREEN
// ==============================

function PageLoader() {

  const { settings } = useGym()

  return (

    <div className="min-h-screen bg-[#090b0e] text-white flex flex-col items-center justify-center gap-4">

      <LoaderCircle
        size={45}
        className="animate-spin"
        style={{
          color: settings.primaryColor
        }}
      />

      <h2 className="text-xl font-bold">

        {settings.gymName}

      </h2>

      <p className="text-gray-400 text-sm">

        Loading application...

      </p>

    </div>

  )

}

// ==============================
// MAIN APPLICATION
// ==============================

function App() {

  const [page, setPage] = useState('home')

  const { user, logout } = useAuth()

  const validPages = [
    'home',
    'plans',
    'trainers',
    'gallery',
    'contact',
    'login',
    'register',
    'forgot-password',
    'admin',
    'member'
  ]

  // Centralized Navigation

  function handlePageChange(newPage) {

    if (!validPages.includes(newPage)) return

    if (
      user &&
      (
        newPage === 'login' ||
        newPage === 'forgot-password'
      )
    ) {

      logout()

    }

    setPage(newPage)

    window.scrollTo(0, 0)

  }

  // Protected Admin Dashboard

  if (page === 'admin' && user?.role === 'admin') {

    return (

      <Suspense fallback={<PageLoader />}>

        <AdminLayout
          setPage={handlePageChange}
        />

      </Suspense>

    )

  }

  // Protected Member Dashboard

  if (page === 'member' && user?.role === 'member') {

    return (

      <Suspense fallback={<PageLoader />}>

        <MemberLayout
          setPage={handlePageChange}
        />

      </Suspense>

    )

  }

  // Unauthorized Dashboard Access

  const currentPage =
    page === 'admin' || page === 'member'
      ? 'login'
      : page

  // Render Public Pages

  function renderPage() {

    switch (currentPage) {

      case 'home':

        return (

          <>

            <Hero setPage={handlePageChange} />

            <Features />

            <Plans setPage={handlePageChange} />

            <Trainers />

            <Gallery />

            <Contact />

          </>

        )

      case 'plans':

        return (

          <Plans
            setPage={handlePageChange}
          />

        )

      case 'trainers':

        return <Trainers />

      case 'gallery':

        return <Gallery />

      case 'contact':

        return <Contact />

      case 'login':

        return (

          <Login
            setPage={handlePageChange}
          />

        )

      case 'register':

        return (

          <Register
            setPage={handlePageChange}
          />

        )

      case 'forgot-password':

        return (

          <ForgotPassword
            setPage={handlePageChange}
          />

        )

      default:

        return (

          <Hero
            setPage={handlePageChange}
          />

        )

    }

  }

  // Authentication Pages

  const isAuthPage =
    currentPage === 'login' ||
    currentPage === 'register' ||
    currentPage === 'forgot-password'

  // Public Website Layout

  return (

    <div className="bg-black min-h-screen text-white flex flex-col">

      {currentPage !== 'forgot-password' && (

        <Navbar
          setPage={handlePageChange}
        />

      )}

      <main className="flex-1 min-w-0">

        <Suspense fallback={<PageLoader />}>

          {renderPage()}

        </Suspense>

      </main>

      {!isAuthPage && (

        <Footer
          setPage={handlePageChange}
        />

      )}

    </div>

  )

}

export default App