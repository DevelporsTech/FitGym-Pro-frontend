import React, { useState, useEffect, useRef } from 'react'

import {
  MessageSquare,
  MessageSquarePlus,
  Send,
  Clock,
  CheckCircle,
  RefreshCw,
  XCircle,
  CalendarDays,
  AlertCircle,
  ShieldCheck
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useGymData } from '../context/GymDataContext'
import { useToast } from '../context/ToastContext'
import { useAuth } from '../context/AuthContext'
import api from '../api/axios'

import EmptyState from '../components/EmptyState'

function MemberComplaints() {

  const { settings } = useGym()

  const {
    submitComplaint
  } = useGymData()

  const { showToast } = useToast()

  const { user, membership: member } = useAuth()
  const [complaints, setComplaints] = useState([])
  const [historyLoading, setHistoryLoading] = useState(true)
  const [historyError, setHistoryError] = useState('')
  const [saving, setSaving] = useState(false)
  const refreshRef = useRef(null)
  const savingRef = useRef(false)

  useEffect(() => {
    let active = true
    let busy = false
    setComplaints([])
    setHistoryLoading(true)
    async function refresh() {
      if (!active || busy || user?.role !== 'member') return
      busy = true
      try {
        const records = []
        let page = 1
        let totalPages = 1
        do {
          const { data } = await api.get('/complaints/my-complaints', {
            params: { page, limit: 50 }
          })
          if (!data.success) throw new Error(data.message || 'Unable to load complaints')
          if (!active) return
          records.push(...(data.complaints || []))
          totalPages = Number(data.totalPages || 1)
          page += 1
        } while (page <= totalPages)
        if (active) {
          setComplaints(records.map(item => ({ ...item, id: item._id || item.id })))
          setHistoryError('')
        }
      } catch (error) {
        if (active) setHistoryError(error.response?.data?.message || error.message || 'Unable to load complaints')
      } finally {
        busy = false
        if (active) setHistoryLoading(false)
      }
    }
    refreshRef.current = refresh
    refresh()
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') refresh()
    }, 15000)
    window.addEventListener('focus', refresh)
    return () => {
      active = false
      refreshRef.current = null
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [user?.id, user?.role])

  const primaryColor = settings.primaryColor

  const [statusFilter, setStatusFilter] = useState('All')

  const [error, setError] = useState('')

  const [formData, setFormData] = useState({
    subject: '',
    category: '',
    priority: 'Medium',
    description: ''
  })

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

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary) transition'

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5 md:p-6'


  // Complaint Statistics

  const pendingComplaints = complaints.filter(
    complaint => complaint.status === 'Pending'
  ).length

  const inProgressComplaints = complaints.filter(
    complaint => complaint.status === 'In Progress'
  ).length

  const resolvedComplaints = complaints.filter(
    complaint => complaint.status === 'Resolved'
  ).length

  const stats = [
    {
      title: 'Total Complaints',
      value: complaints.length,
      icon: MessageSquare,
      color: primaryColor
    },
    {
      title: 'Pending',
      value: pendingComplaints,
      icon: Clock,
      color: '#eab308'
    },
    {
      title: 'In Progress',
      value: inProgressComplaints,
      icon: RefreshCw,
      color: '#3b82f6'
    },
    {
      title: 'Resolved',
      value: resolvedComplaints,
      icon: CheckCircle,
      color: '#22c55e'
    }
  ]

  // Filter Complaints

  const filteredComplaints = complaints
    .filter(complaint =>
      statusFilter === 'All' ||
      complaint.status === statusFilter
    )
    .sort((a, b) =>
      String(b.date).localeCompare(String(a.date))
    )

  // Format Date

  function formatDate(date) {

    if (!date) return '-'

    const value = date.includes('T')
      ? new Date(date)
      : new Date(`${date}T00:00:00`)

    return value.toLocaleDateString('en-GB', {
      timeZone: 'Asia/Karachi',
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    })

  }

  // Complaint Status Styles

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

  // Complaint Priority Styles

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

  // Handle Input Changes

  function handleChange(e) {

    const { name, value } = e.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))

    setError('')

  }

  // Submit Complaint

  async function handleSubmit(e) {
    e.preventDefault()
    if (savingRef.current) return
    setError('')
    if (!member) return
    const subject = formData.subject.trim()
    const description = formData.description.trim()
    if (subject.length < 3 || description.length < 10) {
      setError('Enter a subject of at least 3 characters and a description of at least 10 characters.')
      return
    }
    savingRef.current = true
    setSaving(true)
    try {
      const result = await submitComplaint({ ...formData, subject, description })
      if (!result.success) throw new Error(result.message || 'Unable to submit complaint')
      showToast(result.message || 'Complaint submitted successfully.', 'success')
      setFormData({ subject: '', category: '', priority: 'Medium', description: '' })
      setStatusFilter('All')
      await refreshRef.current?.()
    } catch (error) {
      const message = error.response?.data?.message || error.message || 'Unable to submit complaint'
      setError(message)
      showToast(message, 'error')
    } finally {
      savingRef.current = false
      setSaving(false)
    }
  }

  if (!member) {

    return (
      <EmptyState
        title="Member Not Found"
        description="Please contact your gym administrator."
        icon={AlertCircle}
      />
    )

  }

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div>

        <h1 className="text-3xl font-bold">

          My Complaints

        </h1>

        <p className="text-gray-400 mt-2">

          Submit your concerns and track responses from the gym administration.

        </p>

      </div>

      {/* Complaint Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">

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

            <p className="text-gray-400 mt-4">

              {stat.title}

            </p>

            <h2 className="text-3xl font-bold mt-2">

              {stat.value}

            </h2>

          </div>

        ))}

      </div>

      {/* Submit Complaint Form */}

      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-6">

          <div
            className="w-12 h-12 rounded-lg flex items-center justify-center"
            style={{
              color: primaryColor,
              backgroundColor: `${primaryColor}20`
            }}
          >

            <MessageSquarePlus size={25} />

          </div>

          <div>

            <h2 className="text-xl font-bold">

              Submit a Complaint

            </h2>

            <p className="text-gray-400 text-sm mt-1">

              We value your feedback.

            </p>

          </div>

        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-5"
        >

          {/* Complaint Subject */}

          <div>

            <label
              htmlFor="complaint-subject"
              className="block text-gray-300 mb-2 text-sm"
            >

              Complaint Subject

            </label>

            <input
              id="complaint-subject"
              type="text"
              name="subject"
              placeholder="Enter complaint subject"
              value={formData.subject}
              onChange={handleChange}
              disabled={saving}
              className={inputStyle}
              minLength={3}
              maxLength={100}
              required
            />

          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            {/* Complaint Category */}

            <div>

              <label
                htmlFor="complaint-category"
                className="block text-gray-300 mb-2 text-sm"
              >

                Category

              </label>

              <select
                id="complaint-category"
                name="category"
                value={formData.category}
                onChange={handleChange}
              disabled={saving}
                className={inputStyle}
                required
              >

                <option value="">

                  Select Category

                </option>

                {categories.map(category => (

                  <option
                    key={category}
                    value={category}
                  >

                    {category}

                  </option>

                ))}

              </select>

            </div>

            {/* Complaint Priority */}

            <div>

              <label
                htmlFor="complaint-priority"
                className="block text-gray-300 mb-2 text-sm"
              >

                Priority

              </label>

              <select
                id="complaint-priority"
                name="priority"
                value={formData.priority}
                onChange={handleChange}
              disabled={saving}
                className={inputStyle}
                required
              >

                {priorities.map(priority => (

                  <option
                    key={priority}
                    value={priority}
                  >

                    {priority}

                  </option>

                ))}

              </select>

            </div>

          </div>

          {/* Complaint Description */}

          <div>

            <label
              htmlFor="complaint-description"
              className="block text-gray-300 mb-2 text-sm"
            >

              Description

            </label>

            <textarea
              id="complaint-description"
              name="description"
              placeholder="Describe your complaint in detail..."
              value={formData.description}
              onChange={handleChange}
              disabled={saving}
              rows={5}
              minLength={10}
              maxLength={2000}
              className={`${inputStyle} resize-y`}
              required
            />

            <p className="text-gray-500 text-xs text-right mt-2">

              {formData.description.length}/2000 characters

            </p>

          </div>

          {/* Validation Error */}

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

          {/* Submit Button */}

          <button
            type="submit"
            disabled={saving}
            className="w-full sm:w-auto flex items-center justify-center gap-3 px-7 py-3 rounded-lg font-semibold text-white cursor-pointer hover:opacity-90 transition"
            style={{
              backgroundColor: primaryColor
            }}
          >

            <Send size={19} />

            {saving ? 'Submitting...' : 'Submit Complaint'}

          </button>

        </form>

      </div>

      {/* Complaint History Heading */}

      <div className="flex flex-wrap items-center justify-between gap-4">

        <div>

          <h2 className="text-2xl font-bold">

            Complaint History

          </h2>

          <p className="text-gray-400 text-sm mt-1">

            Track your submitted complaints.

          </p>

        </div>

        <select
          aria-label="Filter complaint status"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className={`${inputStyle} sm:w-48`}
        >

          <option value="All">All Status</option>

          <option value="Pending">Pending</option>

          <option value="In Progress">In Progress</option>

          <option value="Resolved">Resolved</option>

          <option value="Rejected">Rejected</option>

        </select>

      </div>

      <button type="button" onClick={() => refreshRef.current?.()} className="flex items-center gap-2 text-gray-300 hover:text-white">
        <RefreshCw size={18} /> Refresh Complaints
      </button>
      {historyError && <p role="alert" className="text-red-400">{historyError}</p>}
      {/* Complaint History */}

      {historyLoading ? (
        <p className="text-gray-400">Loading complaints...</p>
      ) : filteredComplaints.length === 0 ? (

        <EmptyState
          title="No Complaints Found"
          description="There are no complaints matching the selected status."
          icon={MessageSquare}
          buttonText={
            statusFilter !== 'All'
              ? 'Clear Filter'
              : undefined
          }
          onAction={() => setStatusFilter('All')}
        />

      ) : (

        <div className="space-y-5">

          {filteredComplaints.map(complaint => (

            <div
              key={complaint.id}
              className={cardStyle}
            >

              {/* Complaint Header */}

              <div className="flex flex-wrap items-start justify-between gap-3">

                <div className="min-w-0">

                  <p
                    className="text-xs font-semibold break-all"
                    style={{ color: primaryColor }}
                  >

                    {complaint.id}

                  </p>

                  <h3 className="text-xl font-bold mt-2 wrap-break-word">

                    {complaint.subject}

                  </h3>

                </div>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${getStatusStyle(
                    complaint.status
                  )}`}
                >

                  {complaint.status}

                </span>

              </div>

              {/* Complaint Details */}

              <div className="flex flex-wrap items-center gap-3 mt-4">

                <span className="bg-gray-800 text-gray-300 px-3 py-1 rounded-full text-xs">

                  {complaint.category}

                </span>

                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${getPriorityStyle(
                    complaint.priority
                  )}`}
                >

                  {complaint.priority} Priority

                </span>

                <div className="flex items-center gap-2 text-gray-400 text-sm">

                  <CalendarDays size={16} />

                  {formatDate(complaint.date)}

                </div>

              </div>

              {/* Complaint Description */}

              <div className="bg-[#090b0e] rounded-lg p-4 mt-5">

                <p className="text-gray-300 leading-relaxed whitespace-pre-wrap wrap-break-word">

                  {complaint.description}

                </p>

              </div>

              {/* Admin Response */}

              {complaint.response ? (

                <div className="bg-green-500/5 border border-green-500/20 rounded-lg p-4 mt-5">

                  <div className="flex items-center gap-2 text-green-400">

                    <ShieldCheck size={21} />

                    <h4 className="font-semibold">

                      Admin Response

                    </h4>

                  </div>

                  <p className="text-gray-300 text-sm leading-relaxed mt-3 whitespace-pre-wrap wrap-break-word">

                    {complaint.response}

                  </p>

                  {complaint.updatedAt && (

                    <p className="text-gray-500 text-xs mt-3">

                      Updated: {formatDate(complaint.updatedAt)}

                    </p>

                  )}

                </div>

              ) : (

                <div className="flex items-center gap-2 text-gray-500 text-sm mt-5">

                  {complaint.status === 'Rejected' ? (

                    <XCircle size={17} />

                  ) : (

                    <Clock size={17} />

                  )}

                  Awaiting administrator response.

                </div>

              )}

            </div>

          ))}

        </div>

      )}

    </div>
  )
}

export default MemberComplaints
