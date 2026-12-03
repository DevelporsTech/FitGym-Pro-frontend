import React, { useState } from 'react'

import {
  ArrowRight,
  MapPin
} from 'lucide-react'

import { useGym } from '../context/GymContext'


// Default Hero Background

const defaultHeroImage = '/gym.jpg'


// Dynamic Hero Background

function HeroBackground({ image }) {

  const [currentImage, setCurrentImage] = useState(
    image || defaultHeroImage
  )

  const [failed, setFailed] = useState(false)


  // Handle Image Loading Error

  function handleImageError() {

    if (currentImage !== defaultHeroImage) {

      setCurrentImage(defaultHeroImage)

    } else {

      setFailed(true)

    }

  }


  return (

    <div className="absolute inset-0 bg-[#090b0e]">

      {!failed && (

        <img
          src={currentImage}
          alt=""
          aria-hidden="true"
          onError={handleImageError}
          loading="eager"
          fetchPriority="high"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />

      )}

      {/* Background Overlay */}

      <div className="absolute inset-0 bg-linear-to-r from-black/95 via-black/75 to-black/30" />

      <div className="absolute inset-0 bg-black/10" />

    </div>

  )

}


// Hero Component

function Hero({ setPage }) {

  const { settings } = useGym()

  const primaryColor =
    settings.primaryColor || '#f97316'

  const heroImage =
    settings.heroImage || defaultHeroImage


  // Dynamic Hero Text

  const heroHeading =
    settings.heroHeading?.trim() || 'BUILD STRENGTH.'

  const heroHighlight =
    settings.heroHighlight ?? 'STAY FIT.'

  const heroDescription =
    settings.heroDescription ??
    'Modern equipment. Expert trainers. Flexible plans.'

  const heroPrimaryButton =
    settings.heroPrimaryButton?.trim() || 'Join Now'

  const heroSecondaryButton =
    settings.heroSecondaryButton?.trim() || 'View Plans'


  // Handle Navigation

  function handleNavigation(page) {

    setPage(page)

    window.scrollTo(0, 0)

  }


  return (

    <section className="relative min-h-dvh md:min-h-[80vh] lg:min-h-[calc(100dvh-80px)] flex items-center bg-[#090b0e] overflow-hidden">

      {/* Dynamic Hero Background */}

      <HeroBackground
        key={heroImage}
        image={heroImage}
      />


      {/* Hero Content */}

      <div className="relative z-10 w-full max-w-7xl mx-auto px-6 lg:px-12 py-10">

        <div className="max-w-2xl min-w-0">


          {/* Gym Location */}

          {settings.address && (

            <div
              className="flex items-center gap-2 mb-5"
              style={{
                color: primaryColor
              }}
            >

              <MapPin
                size={18}
                className="shrink-0"
              />

              <span className="text-sm font-semibold wrap-break-word drop-shadow-md">

                {settings.address}

              </span>

            </div>

          )}


          {/* Dynamic Main Heading */}

          <h1 className="text-4xl sm:text-5xl lg:text-[52px] font-black leading-[1.15] tracking-tight text-white wrap-break-word drop-shadow-lg">

            {heroHeading}


            {/* Dynamic Highlighted Heading */}

            {heroHighlight.trim() && (

              <span
                className="block mt-1 wrap-break-word"
                style={{
                  color: primaryColor
                }}
              >

                {heroHighlight}

              </span>

            )}

          </h1>


          {/* Dynamic Gym Name */}

          <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-white mt-4 tracking-tight wrap-break-word drop-shadow-lg">

            {settings.gymName.toUpperCase()}

          </h2>


          {/* Dynamic Gym Tagline */}

          {settings.tagline && (

            <p
              className="text-base md:text-lg font-semibold mt-3 wrap-break-word drop-shadow-md"
              style={{
                color: primaryColor
              }}
            >

              {settings.tagline}

            </p>

          )}


          {/* Dynamic Hero Description */}

          {heroDescription.trim() && (

            <p className="text-gray-100 text-base md:text-lg font-medium leading-relaxed max-w-xl mt-4 wrap-break-word drop-shadow-md">

              {heroDescription}

            </p>

          )}


          {/* Dynamic Hero Buttons */}

          <div className="flex flex-wrap items-center gap-4 mt-7">


            {/* Primary Button */}

            <button
              type="button"
              onClick={() => handleNavigation('register')}
              className="flex items-center justify-center gap-3 max-w-full px-7 py-3.5 rounded-lg text-white font-bold cursor-pointer hover:opacity-90 hover:-translate-y-0.5 transition-all duration-300 shadow-lg"
              style={{
                backgroundColor: primaryColor
              }}
            >

              <span className="min-w-0 wrap-break-word">

                {heroPrimaryButton}

              </span>

              <ArrowRight
                size={20}
                className="shrink-0"
              />

            </button>


            {/* Secondary Button */}

            <button
              type="button"
              onClick={() => handleNavigation('plans')}
              className="max-w-full px-7 py-3.5 rounded-lg border border-white/80 bg-white/5 backdrop-blur-sm text-white font-semibold wrap-break-word hover:bg-white hover:text-black hover:-translate-y-0.5 cursor-pointer transition-all duration-300"
            >

              {heroSecondaryButton}

            </button>

          </div>

        </div>

      </div>

    </section>

  )

}

export default Hero