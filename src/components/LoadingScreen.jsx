
import React from 'react'
import { Dumbbell, LoaderCircle } from 'lucide-react'
import { useGym } from '../context/GymContext'

function LoadingScreen({ message = 'Loading...' }) {

  const { settings } = useGym()

  return (
    <div
      role="status"
      className="min-h-screen bg-[#090b0e] text-white flex flex-col items-center justify-center"
    >

      {settings.logo ? (

        <img
          src={settings.logo}
          alt="Gym Logo"
          className="w-24 h-24 object-contain"
        />

      ) : (

        <Dumbbell
          size={65}
          style={{ color: settings.primaryColor }}
        />

      )}

      <h1 className="text-3xl font-bold mt-5">

        {settings.gymName}

      </h1>

      <LoaderCircle
        size={35}
        className="animate-spin mt-8"
        style={{ color: settings.primaryColor }}
      />

      <p className="text-gray-400 mt-4">

        {message}

      </p>

    </div>
  )
}

export default LoadingScreen
