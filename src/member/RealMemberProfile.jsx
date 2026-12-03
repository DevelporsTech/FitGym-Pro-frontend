
import React from 'react'

import {
  UserRound,
  Mail,
  Phone,
  CreditCard,
  CalendarDays,
  ShieldCheck
} from 'lucide-react'

import { useAuth } from '../context/AuthContext'

import { useGym } from '../context/GymContext'

function RealMemberProfile() {

  const { user, membership } = useAuth()

  const { settings } = useGym()

  function formatDate(date) {

    if (!date) return 'Not available'

    return new Date(date).toLocaleDateString('en-PK')

  }

  if (!user) {

    return (

      <div className="p-6 text-gray-400">

        Please login to view your profile.

      </div>

    )

  }

  const details = [

    {
      label: 'Full Name',
      value: user.name,
      icon: UserRound
    },

    {
      label: 'Email Address',
      value: user.email,
      icon: Mail
    },

    {
      label: 'Phone Number',
      value: membership?.phone || 'Not available',
      icon: Phone
    },

    {
      label: 'Membership Plan',
      value: membership?.plan?.name || 'No Plan',
      icon: CreditCard
    },

    {
      label: 'Joining Date',
      value: formatDate(membership?.joining),
      icon: CalendarDays
    },

    {
      label: 'Expiry Date',
      value: formatDate(membership?.expiry),
      icon: CalendarDays
    },

    {
      label: 'Membership Status',
      value: membership?.status || 'Not available',
      icon: ShieldCheck
    }

  ]

  return (

    <div className="space-y-6 text-white">

      <div>

        <h1 className="text-3xl font-bold">

          My Profile

        </h1>

        <p className="text-gray-400 mt-2">

          View your personal and membership information.

        </p>

      </div>

      <div className="bg-[#111418] border border-gray-800 rounded-2xl p-6">

        <div className="flex items-center gap-5">

          <div

            className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-bold"

            style={{

              backgroundColor: settings.primaryColor

            }}

          >

            {user.name?.charAt(0).toUpperCase() || 'M'}

          </div>

          <div className="min-w-0">

            <h2 className="text-2xl font-bold">

              {user.name}

            </h2>

            <p className="text-gray-400 break-all">

              {user.email}

            </p>

            {user.isVerified && (

              <span className="inline-block text-green-400 text-sm mt-2">

                Verified Member

              </span>

            )}

          </div>

        </div>

      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

        {details.map(item => {

          const Icon = item.icon

          return (

            <div

              key={item.label}

              className="bg-[#111418] border border-gray-800 rounded-xl p-5 flex items-center gap-4"

            >

              <div

                className="p-3 rounded-xl"

                style={{

                  backgroundColor: `${settings.primaryColor}20`,

                  color: settings.primaryColor

                }}

              >

                <Icon size={24} />

              </div>

              <div className="min-w-0">

                <p className="text-gray-400 text-sm">

                  {item.label}

                </p>

                <h3 className="font-semibold mt-1 break-all">

                  {item.value}

                </h3>

              </div>

            </div>

          )

        })}

      </div>

    </div>

  )

}

export default RealMemberProfile
