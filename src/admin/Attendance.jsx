
import React, { useState, useRef } from 'react'
import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Search,
  CalendarDays,
  LogIn,
  LogOut,
  CheckCircle,
  History,
  RefreshCw
} from 'lucide-react'

import api from '../api/axios'
import { useGymData } from '../context/GymDataContext'

// Get Current Pakistan Date

function getToday() {

  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit'
  }).formatToParts(new Date())
  return ['year', 'month', 'day'].map(type => parts.find(part => part.type === type).value).join('-')

}

// Initial Attendance Records

export const initialAttendance = []

function Attendance() {

  const { members, attendance, refreshData, loading, error } = useGymData()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [actionError, setActionError] = useState('')
  const lock = useRef(false)

  const [search, setSearch] = useState('')
  const [selectedDate, setSelectedDate] = useState(getToday())
  const [statusFilter, setStatusFilter] = useState('All')
  const [activeTab, setActiveTab] = useState('daily')

  // Today's Date

  const today = getToday()

  // Selected Date Attendance

  const dailyAttendance = attendance.filter(
    record => record.date === selectedDate
  )

  // Members Available on Selected Date

  const dailyMembers = members.filter(
    member => member.joining <= selectedDate
  )

  // Attendance Statistics

  const presentMembers = dailyMembers.filter(member =>
    dailyAttendance.some(
      record => record.memberId === member.id
    )
  ).length

  const absentMembers = dailyMembers.length - presentMembers

  const currentlyInside = attendance.filter(
    record => record.date === today && !record.checkOut
  ).length

  const stats = [
    {
      title: 'Total Members',
      value: dailyMembers.length,
      icon: Users,
      color: 'text-orange-500',
      background: 'bg-orange-500/10'
    },
    {
      title: 'Present',
      value: presentMembers,
      icon: UserCheck,
      color: 'text-green-500',
      background: 'bg-green-500/10'
    },
    {
      title: 'Not Checked In',
      value: absentMembers,
      icon: UserX,
      color: 'text-red-500',
      background: 'bg-red-500/10'
    },
    {
      title: 'Currently Inside Today',
      value: currentlyInside,
      icon: Clock,
      color: 'text-blue-500',
      background: 'bg-blue-500/10'
    }
  ]

  // Save attendance through the backend

  async function runAction(action, successMessage) {
    if (lock.current || loading) return
    lock.current = true
    setBusy(true)
    setMessage('')
    setActionError('')
    try {
      const res = await action()
      if (!res.data.success) throw new Error(res.data.message || 'Attendance request failed')
      const refreshed = await refreshData()
      setMessage(refreshed ? successMessage : `${successMessage} Please refresh to see the latest records.`)
    } catch (error) {
      setActionError(error.response?.data?.message || error.message || 'Unable to save attendance')
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function checkIn(member) {
    if (selectedDate !== getToday() || member.status !== 'Active') return
    await runAction(
      () => api.post('/attendance/check-in', { memberId: member.id }),
      'Member checked in successfully.'
    )
  }

  async function checkOut(record) {
    if (selectedDate !== getToday() || !record?.id || record.checkOut) return
    await runAction(
      () => api.patch(`/attendance/${record.id}/check-out`),
      'Member checked out successfully.'
    )
  }

  // Search and Filter Members

  const filteredMembers = dailyMembers.filter(member => {

    const query = search.trim().toLowerCase()

    const matchesSearch =
      member.name.toLowerCase().includes(query) ||
      member.id.toLowerCase().includes(query)

    const record = dailyAttendance.find(
      item => item.memberId === member.id
    )

    const status = record ? 'Present' : 'Absent'

    const matchesStatus =
      statusFilter === 'All' ||
      statusFilter === status

    return matchesSearch && matchesStatus

  })

  // Search Attendance History

  const filteredHistory = attendance.filter(record => {

    const query = search.trim().toLowerCase()

    return (
      record.memberName.toLowerCase().includes(query) ||
      record.memberId.toLowerCase().includes(query) ||
      record.date.includes(query)
    )

  })

  // Attendance Percentage

  const attendancePercentage = dailyMembers.length
    ? Math.round(
        presentMembers / dailyMembers.length * 100
      )
    : 0

  return (

    <div className="p-4 md:p-8">

      {/* Page Heading */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">

        <div>

          <h1 className="text-3xl font-bold">
            Attendance Management
          </h1>

          <p className="text-gray-400 mt-2">
            Track daily member check-ins and check-outs
          </p>

        </div>

        <button
          onClick={() => {
            setSelectedDate(today)
            setActiveTab('daily')
          }}
          className="bg-orange-500 hover:bg-orange-600 text-white px-5 py-3 rounded-lg flex items-center justify-center gap-2 font-semibold cursor-pointer"
        >

          <CalendarDays size={20} />

          Today's Attendance

        </button>

      </div>

      <div className="flex flex-wrap items-center gap-3 mb-5">
        <button type="button" disabled={busy || loading} onClick={() => refreshData()} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-700 disabled:opacity-50">
          <RefreshCw size={18} /> Refresh Attendance
        </button>
        {(loading || busy) && <p className="text-gray-400">Loading attendance...</p>}
        {(error || actionError) && <p role="alert" className="text-red-400">{actionError || error}</p>}
        {message && <p role="status" className="text-green-400">{message}</p>}
      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

        {stats.map(stat => (

          <div
            key={stat.title}
            className="bg-[#111418] border border-gray-800 rounded-xl p-5"
          >

            <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${stat.background}`}>

              <stat.icon
                size={24}
                className={stat.color}
              />

            </div>

            <p className="text-gray-400 text-sm">
              {stat.title}
            </p>

            <h2 className="text-3xl font-bold mt-2">
              {stat.value}
            </h2>

          </div>

        ))}

      </div>

      {/* Attendance Progress */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl p-6 mb-8">

        <div className="flex justify-between items-center mb-4">

          <div>

            <h2 className="text-lg font-bold">
              Daily Attendance Rate
            </h2>

            <p className="text-gray-400 text-sm mt-1">

              {presentMembers} of {dailyMembers.length} members checked in

            </p>

          </div>

          <span className="text-3xl font-bold text-orange-500">

            {attendancePercentage}%

          </span>

        </div>

        <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">

          <div
            className="h-full bg-orange-500 rounded-full transition-all duration-500"
            style={{
              width: `${attendancePercentage}%`
            }}
          />

        </div>

      </div>

      {/* Daily and History Tabs */}

      <div className="flex flex-wrap gap-3 mb-6">

        <button
          onClick={() => {
            setActiveTab('daily')
            setSearch('')
          }}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold cursor-pointer ${
            activeTab === 'daily'
              ? 'bg-orange-500 text-white'
              : 'bg-[#111418] text-gray-400 border border-gray-800'
          }`}
        >

          <CalendarDays size={19} />

          Daily Attendance

        </button>

        <button
          onClick={() => {
            setActiveTab('history')
            setSearch('')
          }}
          className={`flex items-center gap-2 px-5 py-3 rounded-lg font-semibold cursor-pointer ${
            activeTab === 'history'
              ? 'bg-orange-500 text-white'
              : 'bg-[#111418] text-gray-400 border border-gray-800'
          }`}
        >

          <History size={19} />

          Attendance History

        </button>

      </div>

      {/* Attendance Container */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl">

        {/* Search and Filters */}

        <div className="p-5 border-b border-gray-800 flex flex-col xl:flex-row gap-4">

          <div className="relative flex-1">

            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="text"
              placeholder="Search members..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-[#090b0e] border border-gray-800 rounded-lg pl-12 pr-4 py-3 outline-none focus:border-orange-500"
            />

          </div>

          {activeTab === 'daily' && (

            <>

              <input
                type="date"
                aria-label="Attendance date"
                value={selectedDate}
                max={today}
                onChange={e => {
                  if (e.target.value) {
                    setSelectedDate(e.target.value)
                  }
                }}
                className="bg-[#090b0e] border border-gray-800 rounded-lg px-4 py-3 outline-none scheme-dark"
              />

              <select
                aria-label="Filter attendance status"
                value={statusFilter}
                onChange={e => setStatusFilter(e.target.value)}
                className="bg-[#090b0e] border border-gray-800 rounded-lg px-4 py-3 outline-none cursor-pointer"
              >

                <option value="All">All Status</option>

                <option value="Present">Present</option>

                <option value="Absent">Not Checked In</option>

              </select>

            </>

          )}

        </div>

        {/* Previous Date Notice */}

        {activeTab === 'daily' && selectedDate !== today && (

          <div className="mx-5 mt-5 bg-orange-500/10 border border-orange-500/20 rounded-lg p-4 text-orange-400 text-sm">

            You are viewing previous attendance records.
            Check-in and check-out are only available for today.

          </div>

        )}

        {/* Daily Attendance Table */}

        {activeTab === 'daily' && (

          <div className="overflow-x-auto">

            <table className="w-full text-left whitespace-nowrap">

              <thead className="bg-[#090b0e] text-gray-400 text-sm">

                <tr>

                  <th className="p-5">Member</th>

                  <th className="p-5">Plan</th>

                  <th className="p-5">Check In</th>

                  <th className="p-5">Check Out</th>

                  <th className="p-5">Status</th>

                  <th className="p-5">Actions</th>

                </tr>

              </thead>

              <tbody>

                {filteredMembers.map(member => {

                  const record = dailyAttendance.find(
                    item => item.memberId === member.id
                  )

                  return (

                    <tr
                      key={member.id}
                      className="border-t border-gray-800 hover:bg-white/5"
                    >

                      {/* Member Details */}

                      <td className="p-5">

                        <div className="flex items-center gap-3">

                          <div className="w-11 h-11 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">

                            {member.name.charAt(0).toUpperCase()}

                          </div>

                          <div>

                            <p className="font-semibold">
                              {member.name}
                            </p>

                            <p className="text-gray-500 text-xs mt-1">
                              {member.id}
                            </p>

                          </div>

                        </div>

                      </td>

                      {/* Membership Plan */}

                      <td className="p-5 text-gray-300 text-sm">

                        {member.plan}

                      </td>

                      {/* Check In Time */}

                      <td className="p-5 text-green-400 text-sm">

                        {record?.checkIn || '—'}

                      </td>

                      {/* Check Out Time */}

                      <td className="p-5 text-gray-400 text-sm">

                        {record?.checkOut || '—'}

                      </td>

                      {/* Attendance Status */}

                      <td className="p-5">

                        <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          record
                            ? 'bg-green-500/10 text-green-400'
                            : 'bg-gray-800 text-gray-400'
                        }`}>

                          {record ? 'Present' : 'Not Checked In'}

                        </span>

                      </td>

                      {/* Attendance Actions */}

                      <td className="p-5">

                        {selectedDate !== today ? (

                          <span className="text-gray-500 text-sm">

                            View Only

                          </span>

                        ) : !record ? (

                          <button
                            onClick={() => checkIn(member)}
                            disabled={busy || loading || member.status !== 'Active'}
                            title={member.status !== 'Active' ? 'Active membership required' : 'Check in member'}
                            className="bg-orange-500 hover:bg-orange-600 text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >

                            <LogIn size={17} />

                            {member.status === 'Active' ? 'Check In' : 'Inactive Membership'}

                          </button>

                        ) : !record.checkOut ? (

                          <button
                            onClick={() => checkOut(record)}
                            disabled={busy || loading}
                            className="bg-blue-500/10 text-blue-400 hover:bg-blue-500 hover:text-white px-4 py-2 rounded-lg flex items-center gap-2 text-sm font-semibold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >

                            <LogOut size={17} />

                            Check Out

                          </button>

                        ) : (

                          <div className="flex items-center gap-2 text-green-400 text-sm">

                            <CheckCircle size={18} />

                            Completed

                          </div>

                        )}

                      </td>

                    </tr>

                  )

                })}

                {filteredMembers.length === 0 && (

                  <tr>

                    <td
                      colSpan={6}
                      className="text-center text-gray-500 py-16"
                    >

                      <Users
                        size={45}
                        className="mx-auto mb-4"
                      />

                      No members found

                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        )}

        {/* Attendance History Table */}

        {activeTab === 'history' && (

          <div className="overflow-x-auto">

            <table className="w-full text-left whitespace-nowrap">

              <thead className="bg-[#090b0e] text-gray-400 text-sm">

                <tr>

                  <th className="p-5">Member</th>

                  <th className="p-5">Date</th>

                  <th className="p-5">Plan</th>

                  <th className="p-5">Check In</th>

                  <th className="p-5">Check Out</th>

                  <th className="p-5">Status</th>

                </tr>

              </thead>

              <tbody>

                {filteredHistory.map(record => (

                  <tr
                    key={record.id}
                    className="border-t border-gray-800 hover:bg-white/5"
                  >

                    <td className="p-5">

                      <p className="font-semibold">

                        {record.memberName}

                      </p>

                      <p className="text-gray-500 text-xs mt-1">

                        {record.memberId}

                      </p>

                    </td>

                    <td className="p-5 text-gray-400 text-sm">

                      {record.date}

                    </td>

                    <td className="p-5 text-sm">

                      {record.plan}

                    </td>

                    <td className="p-5 text-green-400 text-sm">

                      {record.checkIn}

                    </td>

                    <td className="p-5 text-gray-400 text-sm">

                      {record.checkOut || '—'}

                    </td>

                    <td className="p-5">

                      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        record.checkOut
                          ? 'bg-green-500/10 text-green-400'
                          : 'bg-yellow-500/10 text-yellow-400'
                      }`}>

                        {record.checkOut
                          ? 'Completed'
                          : 'Open Record'}

                      </span>

                    </td>

                  </tr>

                ))}

                {filteredHistory.length === 0 && (

                  <tr>

                    <td
                      colSpan={6}
                      className="text-center text-gray-500 py-16"
                    >

                      <History
                        size={45}
                        className="mx-auto mb-4"
                      />

                      No attendance records found

                    </td>

                  </tr>

                )}

              </tbody>

            </table>

          </div>

        )}

        {/* Table Footer */}

        <div className="p-5 border-t border-gray-800 text-gray-400 text-sm">

          {activeTab === 'daily'
            ? `Showing ${filteredMembers.length} members`
            : `Showing ${filteredHistory.length} attendance records`}

        </div>

      </div>

    </div>

  )

}

export default Attendance
