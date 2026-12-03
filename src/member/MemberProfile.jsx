
import React, { useState } from 'react'

import {
  UserRound,
  Mail,
  Phone,
  CreditCard,
  Pencil,
  Save,
  X,
  CheckCircle,
  ShieldCheck
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useGymData } from '../context/GymDataContext'
import useMemberData from '../context/useMemberData'

function MemberProfile() {

  const { settings } = useGym()
  const { setMembers } = useGymData()
  const { member } = useMemberData()

  const [isEditing, setIsEditing] = useState(false)
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    name: '',
    phone: ''
  })

  const primaryColor = settings.primaryColor

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-800 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary)'

  function handleEdit() {

    setFormData({
      name: member.name,
      phone: member.phone || ''
    })

    setMessage('')
    setError('')
    setIsEditing(true)

  }

  function handleChange(e) {

    const { name, value } = e.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))

  }

  function handleCancel() {

    setIsEditing(false)
    setError('')

  }

  function handleSave(e) {

    e.preventDefault()

    const name = formData.name.trim()
    const phone = formData.phone.trim()

    if (name.length < 3) {

      setError('Please enter a valid name.')
      return

    }

    if (phone && !/^\+?[\d\s-]{7,20}$/.test(phone)) {

      setError('Please enter a valid phone number.')
      return

    }

    setMembers(previous =>
      previous.map(item =>
        item.id === member.id
          ? {
              ...item,
              name,
              phone
            }
          : item
      )
    )

    setIsEditing(false)
    setError('')
    setMessage('Profile updated successfully.')

  }

  if (!member) {

    return (
      <div className="text-center py-10">

        <UserRound
          size={50}
          className="mx-auto text-gray-500"
        />

        <p className="text-gray-400 mt-4">
          Member profile not found.
        </p>

      </div>
    )

  }

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div>

        <h1 className="text-3xl font-bold">
          My Profile
        </h1>

        <p className="text-gray-400 mt-2">
          View and manage your personal information.
        </p>

      </div>

      {/* Success Message */}

      {message && (

        <div
          role="status"
          className="flex items-center gap-3 bg-green-500/10 border border-green-500/30 text-green-400 rounded-lg p-4"
        >

          <CheckCircle size={21} />

          {message}

        </div>

      )}

      {/* Profile Card */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl overflow-hidden">

        {/* Profile Cover */}

        <div
          className="h-32"
          style={{
            background: `linear-gradient(120deg, ${primaryColor}60, #111418)`
          }}
        />

        <div className="px-6 pb-6">

          <div className="flex flex-wrap items-end justify-between gap-4 -mt-10">

            <div className="relative">

              <div
                className="w-24 h-24 rounded-full border-4 border-[#111418] flex items-center justify-center"
                style={{
                  backgroundColor: primaryColor
                }}
              >

                <UserRound size={45} />

              </div>

            </div>

            {!isEditing && (

              <button
                onClick={handleEdit}
                className="flex items-center gap-2 px-5 py-2.5 rounded-lg font-semibold cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: primaryColor
                }}
              >

                <Pencil size={17} />

                Edit Profile

              </button>

            )}

          </div>

          <h2 className="text-2xl font-bold mt-4">

            {member.name}

          </h2>

          <p className="text-gray-400 mt-1">

            Member ID: {member.id}

          </p>

          <div className="flex items-center gap-2 mt-3">

            <ShieldCheck
              size={18}
              style={{ color: primaryColor }}
            />

            <span style={{ color: primaryColor }}>

              {member.plan} Member

            </span>

          </div>

        </div>

      </div>

      {/* Personal Information */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl p-6">

        <h2 className="text-xl font-bold mb-6">

          Personal Information

        </h2>

        <form
          onSubmit={handleSave}
          className="space-y-6"
        >

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

            {/* Full Name */}

            <div>

              <label
                htmlFor="memberName"
                className="flex items-center gap-2 text-gray-400 text-sm mb-2"
              >

                <UserRound size={17} />

                Full Name

              </label>

              <input
                id="memberName"
                type="text"
                name="name"
                value={
                  isEditing
                    ? formData.name
                    : member.name
                }
                onChange={handleChange}
                readOnly={!isEditing}
                className={inputStyle}
                required
              />

            </div>

            {/* Email */}

            <div>

              <label
                htmlFor="memberEmail"
                className="flex items-center gap-2 text-gray-400 text-sm mb-2"
              >

                <Mail size={17} />

                Email Address

              </label>

              <input
                id="memberEmail"
                type="email"
                value={member.email}
                readOnly
                className={`${inputStyle} opacity-60`}
              />

            </div>

            {/* Phone Number */}

            <div>

              <label
                htmlFor="memberPhone"
                className="flex items-center gap-2 text-gray-400 text-sm mb-2"
              >

                <Phone size={17} />

                Phone Number

              </label>

              <input
                id="memberPhone"
                type="tel"
                name="phone"
                value={
                  isEditing
                    ? formData.phone
                    : member.phone || ''
                }
                onChange={handleChange}
                readOnly={!isEditing}
                placeholder="Enter phone number"
                className={inputStyle}
              />

            </div>

            {/* Membership Plan */}

            <div>

              <label
                htmlFor="memberPlan"
                className="flex items-center gap-2 text-gray-400 text-sm mb-2"
              >

                <CreditCard size={17} />

                Membership Plan

              </label>

              <input
                id="memberPlan"
                type="text"
                value={member.plan}
                readOnly
                className={`${inputStyle} opacity-60`}
              />

            </div>

          </div>

          {error && (

            <p role="alert" className="text-red-400 text-sm">

              {error}

            </p>

          )}

          {isEditing && (

            <div className="flex flex-wrap gap-3 pt-4 border-t border-gray-800">

              <button
                type="submit"
                className="flex items-center gap-2 px-6 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90"
                style={{
                  backgroundColor: primaryColor
                }}
              >

                <Save size={18} />

                Save Changes

              </button>

              <button
                type="button"
                onClick={handleCancel}
                className="flex items-center gap-2 px-6 py-3 border border-gray-700 rounded-lg hover:bg-white/5 cursor-pointer"
              >

                <X size={18} />

                Cancel

              </button>

            </div>

          )}

        </form>

      </div>

      {/* Account Information */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl p-6">

        <div className="flex items-center gap-3">

          <ShieldCheck
            size={25}
            style={{ color: primaryColor }}
          />

          <h2 className="text-xl font-bold">

            Account Information

          </h2>

        </div>

        <p className="text-gray-400 text-sm leading-relaxed mt-3">

          To change your email address, membership plan
          or membership ID, please contact the gym
          administrator.

        </p>

      </div>

    </div>
  )
}

export default MemberProfile
