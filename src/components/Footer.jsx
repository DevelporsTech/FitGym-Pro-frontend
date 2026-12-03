
import React from 'react'

import {
  Dumbbell,
  MapPin,
  Phone,
  Mail,
  Clock,
  ChevronRight
} from 'lucide-react'

import { useGym } from '../context/GymContext'

function Footer({ setPage }) {

  const { settings } = useGym()

  const links = [
    { name: 'Home', page: 'home' },
    { name: 'Membership Plans', page: 'plans' },
    { name: 'Our Trainers', page: 'trainers' },
    { name: 'Gallery', page: 'gallery' },
    { name: 'Contact Us', page: 'contact' }
  ]

  function navigateTo(page) {

    setPage(page)

    window.scrollTo({
      top: 0,
      behavior: 'smooth'
    })

  }

  return (

    <footer className="bg-black border-t border-gray-800 pt-16 px-6">

      <div className="max-w-7xl mx-auto">

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-12 pb-12">

          {/* Gym Branding */}

          <div>

            <div className="flex items-center gap-3 mb-6">

              {settings.logo ? (

                <img
                  src={settings.logo}
                  alt={settings.gymName}
                  className="w-12 h-12 object-contain"
                />

              ) : (

                <Dumbbell
                  size={36}
                  style={{
                    color: settings.primaryColor
                  }}
                />

              )}

              <h2
                className="text-2xl font-black uppercase"
                style={{
                  color: settings.primaryColor
                }}
              >

                {settings.gymName}

              </h2>

            </div>

            <p className="text-gray-400 leading-relaxed">

              {settings.tagline}

            </p>

            <p className="text-gray-500 text-sm mt-4 leading-relaxed">

              A welcoming gym environment with flexible
              memberships and professional support.

            </p>

          </div>

          {/* Quick Links */}

          <div>

            <h3 className="text-lg font-bold mb-6">

              Quick Links

            </h3>

            <div className="space-y-4">

              {links.map(link => (

                <button
                  key={link.page}
                  onClick={() => navigateTo(link.page)}
                  className="flex items-center gap-2 text-gray-400 hover:text-white cursor-pointer text-sm"
                >

                  <ChevronRight
                    size={16}
                    style={{
                      color: settings.primaryColor
                    }}
                  />

                  {link.name}

                </button>

              ))}

            </div>

          </div>

          {/* Contact Information */}

          <div>

            <h3 className="text-lg font-bold mb-6">

              Contact Information

            </h3>

            <div className="space-y-5 text-gray-400 text-sm">

              <div className="flex items-start gap-3">

                <MapPin
                  size={20}
                  className="shrink-0"
                  style={{
                    color: settings.primaryColor
                  }}
                />

                {settings.address}

              </div>

              {settings.phone && (

                <div className="flex items-center gap-3">

                  <Phone
                    size={20}
                    style={{
                      color: settings.primaryColor
                    }}
                  />

                  {settings.phone}

                </div>

              )}

              <div className="flex items-start gap-3">

                <Mail
                  size={20}
                  className="shrink-0"
                  style={{
                    color: settings.primaryColor
                  }}
                />

                <span className="wrap-break-word">

                  {settings.email}

                </span>

              </div>

            </div>

          </div>

          {/* Opening Hours */}

          <div>

            <h3 className="text-lg font-bold mb-6">

              Opening Hours

            </h3>

            <div className="flex items-start gap-3">

              <Clock
                size={22}
                style={{
                  color: settings.primaryColor
                }}
              />

              <div>

                <p className="text-gray-300">

                  {settings.workingDays}

                </p>

                <p className="text-gray-500 text-sm mt-2">

                  {settings.openingTime} - {settings.closingTime}

                </p>

              </div>

            </div>

            <button
              onClick={() => navigateTo('register')}
              style={{
                backgroundColor: settings.primaryColor
              }}
              className="mt-6 px-6 py-3 rounded-lg font-bold cursor-pointer hover:opacity-90"
            >

              Join Our Gym

            </button>

          </div>

        </div>

        <div className="border-t border-gray-800 py-6 flex flex-col md:flex-row items-center justify-between gap-4 text-sm text-gray-500">

          <p>

            © {new Date().getFullYear()} {settings.gymName}.
            All rights reserved.

          </p>

          <p>

            Powered by

            {' '}

            <span
              className="font-bold"
              style={{
                color: settings.primaryColor
              }}
            >

              FitGym Pro

            </span>

          </p>

        </div>

      </div>

    </footer>

  )

}

export default Footer
