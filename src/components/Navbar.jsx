
import React, { useState } from 'react'

import {
  Dumbbell,
  Menu,
  X
} from 'lucide-react'

import { useGym } from '../context/GymContext'


// Dynamic Gym Logo

function GymLogo({ logo, gymName, primaryColor }) {

  const [failed, setFailed] = useState(false)

  if (!logo || failed) {

    return (

      <Dumbbell
        size={32}
        className="shrink-0"
        style={{
          color: primaryColor
        }}
      />

    )

  }

  return (

    <img
      src={logo}
      alt={`${gymName} logo`}
      onError={() => setFailed(true)}
      className="w-11 h-11 object-contain shrink-0"
    />

  )

}


// Navbar Component

function Navbar({ setPage }) {

  const { settings } = useGym()

  const [isOpen, setIsOpen] = useState(false)

  const primaryColor = settings.primaryColor


  // Navigation Links

  const links = [
    { name: 'Home', page: 'home' },
    { name: 'Plans', page: 'plans' },
    { name: 'Trainers', page: 'trainers' },
    { name: 'Gallery', page: 'gallery' },
    { name: 'Contact', page: 'contact' }
  ]


  // Handle Navigation

  function navigateTo(page) {

    setPage(page)

    setIsOpen(false)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })

  }


  return (

    <nav className="bg-black border-b border-gray-800 sticky top-0 z-40">

      <div className="max-w-7xl mx-auto px-5 py-4 flex items-center justify-between gap-5">


        {/* Dynamic Gym Branding */}

        <button
          type="button"
          onClick={() => navigateTo('home')}
          aria-label={`${settings.gymName} home`}
          className="flex items-center gap-3 cursor-pointer min-w-0"
        >

          <GymLogo
            key={settings.logo}
            logo={settings.logo}
            gymName={settings.gymName}
            primaryColor={primaryColor}
          />

          <span
            className="text-xl font-black uppercase truncate"
            style={{
              color: primaryColor
            }}
          >

            {settings.gymName}

          </span>

        </button>


        {/* Desktop Navigation */}

        <div className="hidden lg:flex items-center gap-7">

          {links.map(link => (

            <button
              key={link.page}
              type="button"
              onClick={() => navigateTo(link.page)}
              className="text-gray-300 hover:text-white font-medium cursor-pointer transition"
            >

              {link.name}

            </button>

          ))}

        </div>


        {/* Desktop Buttons */}

        <div className="hidden lg:flex items-center gap-3 shrink-0">

          <button
            type="button"
            onClick={() => navigateTo('login')}
            className="border border-gray-700 px-5 py-2.5 rounded-lg hover:bg-gray-900 cursor-pointer transition"
          >

            Login

          </button>

          <button
            type="button"
            onClick={() => navigateTo('register')}
            style={{
              backgroundColor: primaryColor
            }}
            className="text-white px-5 py-2.5 rounded-lg font-semibold cursor-pointer hover:opacity-90 transition"
          >

            Join Now

          </button>

        </div>


        {/* Mobile Menu Button */}

        <button
          type="button"
          onClick={() => setIsOpen(previous => !previous)}
          aria-label={isOpen ? 'Close navigation' : 'Open navigation'}
          aria-expanded={isOpen}
          aria-controls="mobile-navigation"
          className="lg:hidden text-white cursor-pointer shrink-0"
        >

          {isOpen
            ? <X size={27} />
            : <Menu size={27} />
          }

        </button>

      </div>


      {/* Mobile Navigation */}

      {isOpen && (

        <div
          id="mobile-navigation"
          className="lg:hidden border-t border-gray-800 p-5 space-y-3"
        >

          {links.map(link => (

            <button
              key={link.page}
              type="button"
              onClick={() => navigateTo(link.page)}
              className="block w-full text-left px-4 py-3 text-gray-300 hover:bg-gray-900 rounded-lg cursor-pointer transition"
            >

              {link.name}

            </button>

          ))}

          <button
            type="button"
            onClick={() => navigateTo('login')}
            className="w-full border border-gray-700 py-3 rounded-lg cursor-pointer hover:bg-gray-900 transition"
          >

            Login

          </button>

          <button
            type="button"
            onClick={() => navigateTo('register')}
            style={{
              backgroundColor: primaryColor
            }}
            className="w-full text-white py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90 transition"
          >

            Join Now

          </button>

        </div>

      )}

    </nav>

  )

}

export default Navbar
