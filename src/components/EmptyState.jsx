
import React from 'react'
import { Inbox } from 'lucide-react'
import { useGym } from '../context/GymContext'

function EmptyState({
  title = 'No Records Found',
  description = 'There are no records available.',
  icon: Icon = Inbox,
  buttonText,
  onAction
}) {

  const { settings } = useGym()

  return (
    <div className="bg-[#111418] border border-gray-800 rounded-xl py-14 px-6 text-center">

      <div
        className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
        style={{
          backgroundColor: `${settings.primaryColor}15`
        }}
      >

        <Icon
          size={38}
          style={{ color: settings.primaryColor }}
        />

      </div>

      <h2 className="text-xl font-bold mt-5">

        {title}

      </h2>

      <p className="text-gray-400 mt-3">

        {description}

      </p>

      {buttonText && onAction && (

        <button
          type="button"
          onClick={onAction}
          className="px-6 py-3 rounded-lg font-semibold text-white mt-6 cursor-pointer"
          style={{
            backgroundColor: settings.primaryColor
          }}
        >

          {buttonText}

        </button>

      )}

    </div>
  )
}

export default EmptyState
