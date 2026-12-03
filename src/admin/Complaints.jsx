import React, { useState, useRef } from 'react'

import {
  MessageSquare,
  Clock,
  RefreshCw,
  CheckCircle,
  XCircle,
  Search,
  Eye,
  X,
  Send,
  UserRound,
  CalendarDays,
  AlertCircle
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useGymData } from '../context/GymDataContext'
import { useToast } from '../context/ToastContext'

import EmptyState from '../components/EmptyState'

function Complaints() {

  const { settings } = useGym()

  const { complaints, updateComplaint, refreshData, loading, error: loadError } = useGymData()

  const { showToast } = useToast()

  const primaryColor = settings.primaryColor

  const [search, setSearch] = useState('')

  const [statusFilter, setStatusFilter] = useState('All')

  const [categoryFilter, setCategoryFilter] = useState('All')

  const [priorityFilter, setPriorityFilter] = useState('All')

  const [selectedComplaint, setSelectedComplaint] = useState(null)

  const [status, setStatus] = useState('Pending')

  const [response, setResponse] = useState('')

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const lock = useRef(false)

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5'

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary) transition'

  const statuses = [
    'Pending',
    'In Progress',
    'Resolved',
    'Rejected'
  ]

  const categories = [
    'Equipment',
    'Cleanliness',
    'Trainer',
    'Membership',
    'Payment',
    'Staff',
    'Other'
  ]

  const priorities = [
    'Low',
    'Medium',
    'High'
  ]

  // Complaint Statistics

  const stats = [
    {
      title: 'Total Complaints',
      value: complaints.length,
      icon: MessageSquare,
      color: primaryColor
    },
    {
      title: 'Pending',
      value: complaints.filter(
        item => item.status === 'Pending'
      ).length,
      icon: Clock,
      color: '#eab308'
    },
    {
      title: 'In Progress',
      value: complaints.filter(
        item => item.status === 'In Progress'
      ).length,
      icon: RefreshCw,
      color: '#3b82f6'
    },
    {
      title: 'Resolved',
      value: complaints.filter(
        item => item.status === 'Resolved'
      ).length,
      icon: CheckCircle,
      color: '#22c55e'
    },
    {
      title: 'Rejected',
      value: complaints.filter(
        item => item.status === 'Rejected'
      ).length,
      icon: XCircle,
      color: '#ef4444'
    }
  ]

  // Search and Filters

  const filteredComplaints = complaints
    .filter(complaint => {

      const searchValue = search.trim().toLowerCase()

      const matchesSearch = [
        complaint.id,
        complaint.memberId,
        complaint.memberName,
        complaint.subject
      ].some(value =>
        String(value || '')
          .toLowerCase()
          .includes(searchValue)
      )

      const matchesStatus =
        statusFilter === 'All' ||
        complaint.status === statusFilter

      const matchesCategory =
        categoryFilter === 'All' ||
        complaint.category === categoryFilter

      const matchesPriority =
        priorityFilter === 'All' ||
        complaint.priority === priorityFilter

      return (
        matchesSearch &&
        matchesStatus &&
        matchesCategory &&
        matchesPriority
      )

    })
    .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')))

  // Format Date

  function formatDate(date) {

    if (!date) return '-'

    const value = new Date(date)
    if (Number.isNaN(value.getTime())) return '-'

    return value.toLocaleDateString('en-GB', {
      timeZone: 'Asia/Karachi',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

  }

  // Status Styles

  function getStatusStyle(status) {

    switch (status) {

      case 'Pending':
        return 'bg-yellow-500/10 text-yellow-400'

      case 'In Progress':
        return 'bg-blue-500/10 text-blue-400'

      case 'Resolved':
        return 'bg-green-500/10 text-green-400'

      case 'Rejected':
        return 'bg-red-500/10 text-red-400'

      default:
        return 'bg-gray-500/10 text-gray-400'

    }

  }

  // Priority Styles

  function getPriorityStyle(priority) {

    switch (priority) {

      case 'High':
        return 'bg-red-500/10 text-red-400'

      case 'Medium':
        return 'bg-yellow-500/10 text-yellow-400'

      case 'Low':
        return 'bg-green-500/10 text-green-400'

      default:
        return 'bg-gray-500/10 text-gray-400'

    }

  }

  // Clear Filters

  function clearFilters() {

    setSearch('')
    setStatusFilter('All')
    setCategoryFilter('All')
    setPriorityFilter('All')

  }

  // Open Complaint Modal

  function openComplaint(complaint) {

    setSelectedComplaint(complaint)

    setStatus(complaint.status)

    setResponse(complaint.response || '')

    setError('')

  }

  // Close Complaint Modal

  function closeComplaint() {

    if (lock.current) return

    setSelectedComplaint(null)

    setStatus('Pending')

    setResponse('')

    setError('')

  }

  // Save Admin Response

  async function handleSubmit(e) {
    e.preventDefault()
    if (!selectedComplaint || lock.current || loading) return
    setError('')
    const reply = response.trim()
    if (['Resolved', 'Rejected'].includes(status) && !reply) {
      setError('Please enter a response before resolving or rejecting a complaint.')
      return
    }
    lock.current = true
    setSaving(true)
    setNotice('')
    try {
      const result = await updateComplaint(selectedComplaint._id || selectedComplaint.id, status, reply)
      if (!result?.success) throw new Error(result?.message || 'Unable to save response')
      setSelectedComplaint(null)
      setNotice('Response saved. Refresh complaints if the list has not updated.')
      showToast(result.message || 'Response saved successfully', 'success')
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Unable to save response'
      setError(message)
      showToast(message, 'error')
    } finally {
      lock.current = false
      setSaving(false)
    }
  }

  async function handleRefresh() {
    if (loading || lock.current) return
    setNotice('')
    const success = await refreshData()
    if (!success) setNotice('Unable to refresh complaints. Please try again.')
  }

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div>

        <h1 className="text-3xl font-bold">

          Complaints Management

        </h1>

        <p className="text-gray-400 mt-2">

          Review member complaints and provide timely responses.

        </p>

      </div>

      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={handleRefresh} disabled={loading || saving || Boolean(selectedComplaint)} className="flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-700 disabled:opacity-50" style={{ color: primaryColor }}>
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Refreshing...' : 'Refresh Complaints'}
        </button>
        {notice && <p role="status" className="text-gray-300 text-sm">{notice}</p>}
        {loadError && <p role="alert" className="text-red-400 text-sm">{loadError}</p>}
      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">

        {stats.map(stat => (

          <div
            key={stat.title}
            className={cardStyle}
          >

            <div
              className="w-12 h-12 rounded-lg flex items-center justify-center"
              style={{
                color: stat.color,
                backgroundColor: `${stat.color}20`
              }}
            >

              <stat.icon size={25} />

            </div>

            <p className="text-gray-400 text-sm mt-4">

              {stat.title}

            </p>

            <h2 className="text-3xl font-bold mt-2">

              {stat.value}

            </h2>

          </div>

        ))}

      </div>

      {/* Search and Filters */}

      <div className={cardStyle}>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">

          {/* Search */}

          <div className="relative">

            <Search
              size={20}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="text"
              aria-label="Search complaints"
              placeholder="Search complaints..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className={`${inputStyle} pl-12`}
            />

          </div>

          {/* Status Filter */}

          <select
            aria-label="Filter by status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className={inputStyle}
          >

            <option value="All">All Status</option>

            {statuses.map(item => (

              <option key={item} value={item}>

                {item}

              </option>

            ))}

          </select>

          {/* Category Filter */}

          <select
            aria-label="Filter by category"
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className={inputStyle}
          >

            <option value="All">All Categories</option>

            {categories.map(item => (

              <option key={item} value={item}>

                {item}

              </option>

            ))}

          </select>

          {/* Priority Filter */}

          <select
            aria-label="Filter by priority"
            value={priorityFilter}
            onChange={e => setPriorityFilter(e.target.value)}
            className={inputStyle}
          >

            <option value="All">All Priorities</option>

            {priorities.map(item => (

              <option key={item} value={item}>

                {item}

              </option>

            ))}

          </select>

        </div>

        <div className="flex items-center justify-between gap-3 mt-4">

          <p className="text-gray-400 text-sm">

            Showing {filteredComplaints.length} of {complaints.length} complaints

          </p>

          <button
            type="button"
            onClick={clearFilters}
            className="text-sm font-semibold cursor-pointer hover:opacity-80"
            style={{ color: primaryColor }}
          >

            Clear Filters

          </button>

        </div>

      </div>

      {/* Complaints Table */}

      {loading && complaints.length === 0 ? (
        <p className="text-gray-400">Loading complaints...</p>
      ) : loadError && complaints.length === 0 ? (
        <p className="text-red-400">Complaint records could not be loaded. Please refresh.</p>
      ) : filteredComplaints.length === 0 ? (

        <EmptyState
          title="No Complaints Found"
          description="There are no complaints matching your search or filters."
          icon={MessageSquare}
          buttonText="Clear Filters"
          onAction={clearFilters}
        />

      ) : (

        <div className={cardStyle}>

          <h2 className="text-xl font-bold mb-5">

            All Complaints

          </h2>

          <div className="overflow-x-auto">

            <table className="w-full text-sm whitespace-nowrap">

              <thead className="text-gray-400 border-b border-gray-800">

                <tr>

                  {[
                    'Complaint ID',
                    'Member',
                    'Subject',
                    'Category',
                    'Priority',
                    'Date',
                    'Status',
                    'Actions'
                  ].map(title => (

                    <th
                      key={title}
                      className="text-left p-3 font-medium"
                    >

                      {title}

                    </th>

                  ))}

                </tr>

              </thead>

              <tbody>

                {filteredComplaints.map(complaint => (

                  <tr
                    key={complaint.id}
                    className="border-b border-gray-800 hover:bg-white/5 transition"
                  >

                    {/* Complaint ID */}

                    <td
                      className="p-3 font-medium"
                      title={complaint.id}
                      style={{ color: primaryColor }}
                    >

                      {complaint.id.length > 14
                        ? `${complaint.id.slice(0, 14)}...`
                        : complaint.id}

                    </td>

                    {/* Member */}

                    <td className="p-3">

                      <p className="font-semibold">

                        {complaint.memberName}

                      </p>

                      <p className="text-gray-500 text-xs mt-1">

                        {complaint.memberId}

                      </p>

                    </td>

                    {/* Subject */}

                    <td className="p-3">

                      <p
                        className="max-w-52 truncate"
                        title={complaint.subject}
                      >

                        {complaint.subject}

                      </p>

                    </td>

                    {/* Category */}

                    <td className="p-3">

                      {complaint.category}

                    </td>

                    {/* Priority */}

                    <td className="p-3">

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(
                          complaint.priority
                        )}`}
                      >

                        {complaint.priority}

                      </span>

                    </td>

                    {/* Date */}

                    <td className="p-3 text-gray-400">

                      {formatDate(complaint.date)}

                    </td>

                    {/* Status */}

                    <td className="p-3">

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                          complaint.status
                        )}`}
                      >

                        {complaint.status}

                      </span>

                    </td>

                    {/* Actions */}

                    <td className="p-3">

                      <button
                        type="button"
                        disabled={loading || saving}
                        onClick={() => openComplaint(complaint)}
                        className="flex items-center gap-2 px-3 py-2 rounded-lg font-medium cursor-pointer hover:opacity-80 transition"
                        style={{
                          color: primaryColor,
                          backgroundColor: `${primaryColor}15`
                        }}
                      >

                        <Eye size={17} />

                        View

                      </button>

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

      )}

      {/* Complaint Details Modal */}

      {selectedComplaint && (

        <div
          className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4"
          onClick={closeComplaint}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="complaint-modal-title"
            className="w-full max-w-2xl max-h-[90dvh] overflow-y-auto bg-[#111418] border border-gray-800 rounded-2xl shadow-2xl"
            onClick={e => e.stopPropagation()}
            onKeyDown={e => {
              if (e.key === 'Escape') closeComplaint()
            }}
          >

            {/* Modal Header */}

            <div className="flex items-center justify-between gap-3 p-6 border-b border-gray-800">

              <div className="flex items-center gap-3">

                <div
                  className="w-12 h-12 rounded-lg flex items-center justify-center"
                  style={{
                    color: primaryColor,
                    backgroundColor: `${primaryColor}20`
                  }}
                >

                  <MessageSquare size={25} />

                </div>

                <div>

                  <h2
                    id="complaint-modal-title"
                    className="text-xl font-bold"
                  >

                    Complaint Details

                  </h2>

                  <p className="text-gray-400 text-sm mt-1">

                    Review and respond to this complaint.

                  </p>

                </div>

              </div>

              <button
                type="button"
                autoFocus
                aria-label="Close complaint details"
                disabled={saving}
                onClick={closeComplaint}
                className="text-gray-400 hover:text-white cursor-pointer"
              >

                <X size={25} />

              </button>

            </div>

            <div className="p-6 space-y-6">

              {/* Complaint Information */}

              <div>

                <p
                  className="text-xs font-semibold break-all"
                  style={{ color: primaryColor }}
                >

                  {selectedComplaint.id}

                </p>

                <h3 className="text-2xl font-bold mt-2 wrap-break-word">

                  {selectedComplaint.subject}

                </h3>

                <div className="flex flex-wrap gap-3 mt-4">

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                      selectedComplaint.status
                    )}`}
                  >

                    {selectedComplaint.status}

                  </span>

                  <span
                    className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(
                      selectedComplaint.priority
                    )}`}
                  >

                    {selectedComplaint.priority} Priority

                  </span>

                  <span className="px-3 py-1 rounded-full text-xs bg-gray-800 text-gray-300">

                    {selectedComplaint.category}

                  </span>

                </div>

              </div>

              {/* Member Information */}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-4">

                  <div className="flex items-center gap-2 text-gray-400 text-sm">

                    <UserRound size={18} />

                    Submitted By

                  </div>

                  <p className="font-semibold mt-3">

                    {selectedComplaint.memberName}

                  </p>

                  <p className="text-gray-500 text-xs mt-1">

                    {selectedComplaint.memberId}

                  </p>

                </div>

                <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-4">

                  <div className="flex items-center gap-2 text-gray-400 text-sm">

                    <CalendarDays size={18} />

                    Submitted On

                  </div>

                  <p className="font-semibold mt-3">

                    {formatDate(selectedComplaint.date)}

                  </p>

                </div>

              </div>

              {/* Complaint Description */}

              <div>

                <h3 className="font-semibold mb-3">

                  Complaint Description

                </h3>

                <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-4">

                  <p className="text-gray-300 leading-relaxed whitespace-pre-wrap wrap-break-word">

                    {selectedComplaint.description}

                  </p>

                </div>

              </div>

              {/* Admin Response Form */}

              <form
                onSubmit={handleSubmit}
                className="space-y-5 border-t border-gray-800 pt-6"
              >

                <h3 className="text-xl font-bold">

                  Administrator Response

                </h3>

                {/* Update Status */}

                <div>

                  <label
                    htmlFor="admin-complaint-status"
                    className="block text-gray-300 text-sm mb-2"
                  >

                    Update Complaint Status

                  </label>

                  <select
                    id="admin-complaint-status"
                    disabled={saving}
                    value={status}
                    onChange={e => {
                      setStatus(e.target.value)
                      setError('')
                    }}
                    className={inputStyle}
                  >

                    {statuses.map(item => (

                      <option key={item} value={item}>

                        {item}

                      </option>

                    ))}

                  </select>

                </div>

                {/* Admin Reply */}

                <div>

                  <label
                    htmlFor="admin-complaint-response"
                    className="block text-gray-300 text-sm mb-2"
                  >

                    Response to Member

                  </label>

                  <textarea
                    id="admin-complaint-response"
                    disabled={saving}
                    rows={5}
                    maxLength={2000}
                    required={
                      status === 'Resolved' ||
                      status === 'Rejected'
                    }
                    value={response}
                    onChange={e => {
                      setResponse(e.target.value)
                      setError('')
                    }}
                    placeholder="Write your response to the member..."
                    className={`${inputStyle} resize-y`}
                  />

                  <p className="text-gray-500 text-xs text-right mt-2">

                    {response.length}/2000 characters

                  </p>

                </div>

                {/* Error Message */}

                {error && (

                  <div
                    role="alert"
                    className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-lg p-4"
                  >

                    <AlertCircle
                      size={20}
                      className="text-red-400 shrink-0"
                    />

                    <p className="text-red-400 text-sm">

                      {error}

                    </p>

                  </div>

                )}

                {/* Modal Buttons */}

                <div className="flex flex-col sm:flex-row justify-end gap-3">

                  <button
                    type="button"
                    onClick={closeComplaint}
                    disabled={saving}
                    className="px-6 py-3 border border-gray-700 rounded-lg text-gray-300 hover:bg-white/5 cursor-pointer transition"
                  >

                    Cancel

                  </button>

                  <button
                    type="submit"
                    disabled={saving || loading}
                    className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-white font-semibold cursor-pointer hover:opacity-90 transition"
                    style={{
                      backgroundColor: primaryColor
                    }}
                  >

                    <Send size={18} />

                    {saving ? 'Saving...' : 'Save Response'}

                  </button>

                </div>

              </form>

            </div>

          </div>

        </div>

      )}

    </div>
  )
}

export default Complaints
