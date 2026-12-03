import React from 'react'
import {
  Dumbbell,
  Users,
  CalendarDays,
  MapPin
} from 'lucide-react'

import { useGym } from '../context/GymContext'

function Features() {

  const { settings } = useGym()

  const features = [
    {
      icon: Dumbbell,
      title: 'Modern Equipment',
      description: 'Train with modern gym equipment.'
    },
    {
      icon: Users,
      title: 'Expert Trainers',
      description: 'Get guidance from experienced fitness trainers.'
    },
    {
      icon: CalendarDays,
      title: 'Flexible Plans',
      description: 'Choose a membership plan that suits your schedule.'
    },
    {
      icon: MapPin,
      title: 'Prime Location',
      description: settings.address
    }
  ]

  return (
    <section className="bg-[#090b0e] py-10 px-6 text-white">

      <div className="max-w-5xl mx-auto">

        {/* Section Heading */}

        <div className="text-center mb-8">

          <div className="flex items-center justify-center gap-4">

            {/* Left Line */}

            <div
              className="h-0.5 w-8 md:w-20 shrink-0"
              style={{
                backgroundColor: settings.primaryColor
              }}
            />

            <h2 className="text-4xl font-bold">

              Why Choose

              <span style={{ color: settings.primaryColor }}>
                {' '}Us
              </span>

            </h2>

            {/* Right Line */}

            <div
              className="h-0.5 w-8 md:w-20 shrink-0"
              style={{
                backgroundColor: settings.primaryColor
              }}
            />

          </div>

          <p className="text-gray-400 mt-3">
            Everything you need for your fitness journey
          </p>

        </div>

        {/* Feature Cards */}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">

          {features.map((feature, index) => (

            <div
              key={index}
              className="group bg-[#111418] border border-gray-800 rounded-xl px-8 py-5 hover:border-(--gym-primary) transition duration-300"
            >

              <feature.icon
                size={36}
                style={{ color: settings.primaryColor }}
                className="mb-4"
              />

              <h3 className="text-xl font-bold mb-3">

                {feature.title}

              </h3>

              <div
                className="w-8 h-1 rounded-full mb-4 group-hover:w-16 transition-all duration-300"
                style={{
                  backgroundColor: settings.primaryColor
                }}
              />

              <p className="text-gray-400 leading-relaxed">

                {feature.description}

              </p>

            </div>

          ))}

        </div>

      </div>

    </section>
  )
}

export default Features