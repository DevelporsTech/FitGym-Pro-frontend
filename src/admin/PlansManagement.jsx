import React, { useState, useRef } from 'react'
import {
  ClipboardList,
  CheckCircle,
  Clock,
  Plus,
  Pencil,
  Trash2,
  Check,
  X,
  Search,
  CalendarDays,
  RefreshCw
} from 'lucide-react'

import { useGym } from '../context/GymContext'

import { useGymData } from '../context/GymDataContext'
import api from '../api/axios'

export const initialPlans = []

const emptyForm = {
  name: '',
  price: '',
  duration: '30',
  description: '',
  features: '',
  status: 'Active',
  popular: false
}

function PlansManagement() {

  const { settings } = useGym()
  const { plans, members, refreshData, loading, error: loadError } = useGymData()
  const [busy, setBusy] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')
  const lock = useRef(false)

  function assigned(member, plan) {
    return member.planId ? String(member.planId) === String(plan.id) : member.plan === plan.name
  }

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(emptyForm)
  const [error, setError] = useState('')

  // Statistics

  const activePlans = plans.filter(
    plan => plan.status === 'Active'
  ).length

  const inactivePlans = plans.filter(
    plan => plan.status === 'Inactive'
  ).length

  const stats = [
    {
      title: 'Total Plans',
      value: plans.length,
      icon: ClipboardList,
      color: 'text-orange-500',
      background: 'bg-orange-500/10'
    },
    {
      title: 'Active Plans',
      value: activePlans,
      icon: CheckCircle,
      color: 'text-green-500',
      background: 'bg-green-500/10'
    },
    {
      title: 'Inactive Plans',
      value: inactivePlans,
      icon: Clock,
      color: 'text-yellow-500',
      background: 'bg-yellow-500/10'
    }
  ]

  // Search and Filter Plans

  const filteredPlans = plans.filter(plan => {

    const matchesSearch = plan.name
      .toLowerCase()
      .includes(search.trim().toLowerCase())

    const matchesStatus =
      statusFilter === 'All' ||
      plan.status === statusFilter

    return matchesSearch && matchesStatus

  })

  // Open Add Plan Modal

  function openAddModal() {
    if (lock.current || loading) return

    setEditingId(null)
    setFormData({ ...emptyForm })
    setError('')
    setShowModal(true)

  }

  // Open Edit Plan Modal

  function openEditModal(plan) {
    if (lock.current || loading) return

    setEditingId(plan.id)

    setFormData({
      ...plan,
      price: String(plan.price),
      duration: String(plan.duration),
      features: plan.features.join('\n')
    })

    setError('')
    setShowModal(true)

  }

  // Close Modal

  function closeModal() {
    if (lock.current) return

    setShowModal(false)
    setEditingId(null)
    setError('')

  }

  // Handle Input Changes

  function handleChange(e) {
    if (lock.current) return

    const { name, value, type, checked } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }))

    setError('')

  }

  // Save Membership Plan

  async function handleSubmit(e) {

    e.preventDefault()
    if (lock.current || loading) return

    setError('')

    const name = formData.name.trim()
    const price = Number(formData.price)
    const duration = Number(formData.duration)

    if (!name) {

      setError('Please enter a plan name.')
      return

    }

    if (!Number.isFinite(price) || price <= 0) {

      setError('Please enter a valid price.')
      return

    }

    if (!Number.isInteger(duration) || duration < 1) {

      setError('Duration must be a positive whole number.')
      return

    }

    const duplicateName = plans.some(
      plan =>
        plan.name.toLowerCase() === name.toLowerCase() &&
        plan.id !== editingId
    )

    if (duplicateName) {

      setError('A plan with this name already exists.')
      return

    }

    // Protect Existing Member Records

    const originalPlan = plans.find(
      plan => plan.id === editingId
    )

    if (
      originalPlan &&
      originalPlan.name !== name &&
      members.some(member => assigned(member, originalPlan))
    ) {

      setError('Cannot rename a plan assigned to existing members.')
      return

    }

    const features = formData.features
      .split('\n')
      .map(feature => feature.trim())
      .filter(Boolean)

    if (features.length === 0) {

      setError('Please add at least one plan feature.')
      return

    }

    const updatedPlan = {
      name,
      price,
      duration,
      description: formData.description.trim(),
      features,
      status: formData.status,
      popular: formData.popular
    }

    if (updatedPlan.status === 'Inactive') updatedPlan.popular = false

    await runAction(
      () => editingId
        ? api.put(`/plans/${editingId}`, updatedPlan)
        : api.post('/plans', updatedPlan),
      editingId ? 'Plan updated.' : 'Plan created.',
      true
    )
  }

  async function runAction(action, message, modal = false) {
    if (lock.current || loading) return
    lock.current = true
    setBusy(true)
    setNotice('')
    setActionError('')
    setError('')
    try {
      const res = await action()
      if (!res.data.success) throw new Error(res.data.message || 'Request failed')
      if (modal) {
        setShowModal(false)
        setEditingId(null)
      }
      const refreshed = await refreshData()
      setNotice(refreshed ? message : `${message} Please refresh the list.`)
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Request failed'
      if (modal) setError(message)
      else setActionError(message)
    } finally {
      lock.current = false
      setBusy(false)
    }
  }

  async function toggleStatus(id) {
    const plan = plans.find(item => item.id === id)
    if (!plan) return
    const status = plan.status === 'Active' ? 'Inactive' : 'Active'
    await runAction(() => api.put(`/plans/${id}`, {
      status,
      ...(status === 'Inactive' ? { popular: false } : {})
    }), 'Plan status updated.')
  }

  async function deletePlan(plan) {
    if (lock.current || loading) return
    if (plan.status !== 'Inactive' || members.some(member => assigned(member, plan))) {
      setActionError('Only inactive, unassigned plans can be deleted.')
      return
    }
    if (!window.confirm(`Are you sure you want to delete ${plan.name}?`)) return
    await runAction(() => api.delete(`/plans/${plan.id}`), 'Plan deleted.')
  }

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-800 rounded-lg px-4 py-3 outline-none focus:border-orange-500'

  return (

    <div className="p-4 md:p-8">

      {/* Page Heading */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">

        <div>

          <h1 className="text-3xl font-bold">
            Membership Plans
          </h1>

          <p className="text-gray-400 mt-2">
            Create and manage gym membership packages
          </p>

        </div>

        <button
          onClick={openAddModal}
                 disabled={busy || loading}
          style={{
            backgroundColor: settings.primaryColor
          }}
          className="text-white px-5 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90"
        >

          <Plus size={20} />

          Add New Plan

        </button>

      </div>

      <div className="mb-5 space-y-3">
        <button type="button" disabled={busy || loading} onClick={() => refreshData()} className="flex items-center gap-2 border border-gray-700 rounded-lg px-4 py-2 disabled:opacity-50">
          <RefreshCw size={18} className={loading ? 'animate-spin' : ''} />
          {loading ? 'Loading plans...' : 'Refresh Plans'}
        </button>
        {notice && <p role="status" className="text-green-400">{notice}</p>}
        {(actionError || loadError) && <p role="alert" className="text-red-400">{actionError || loadError}</p>}
      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-5 mb-8">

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

      {/* Search and Filters */}

      <div className="flex flex-col md:flex-row gap-4 mb-8">

        <div className="relative flex-1">

          <Search
            size={20}
            className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
          />

          <input
            type="text"
            placeholder="Search membership plans..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#111418] border border-gray-800 rounded-lg pl-12 pr-4 py-3 outline-none focus:border-orange-500"
          />

        </div>

        <select
          aria-label="Filter plan status"
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className="bg-[#111418] border border-gray-800 rounded-lg px-5 py-3 outline-none cursor-pointer"
        >

          <option value="All">All Plans</option>

          <option value="Active">Active</option>

          <option value="Inactive">Inactive</option>

        </select>

      </div>

      {/* Membership Plan Cards */}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

        {filteredPlans.map(plan => (

          <div
            key={plan.id}
            style={{
              borderColor: plan.popular
                ? settings.primaryColor
                : '#1f2937'
            }}
            className="relative bg-[#111418] border rounded-2xl p-6 flex flex-col"
          >

            {/* Popular Badge */}

            {plan.popular && (

              <div
                style={{
                  backgroundColor: settings.primaryColor
                }}
                className="absolute -top-3 left-1/2 -translate-x-1/2 text-white px-4 py-1 rounded-full text-xs font-bold whitespace-nowrap"
              >

                MOST POPULAR

              </div>

            )}

            {/* Plan Name and Status */}

            <div className="flex justify-between items-center gap-3 mb-4">

              <h2 className="text-2xl font-bold wrap-break-word">

                {plan.name}

              </h2>

              <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                plan.status === 'Active'
                  ? 'bg-green-500/10 text-green-400'
                  : 'bg-gray-800 text-gray-400'
              }`}>

                {plan.status}

              </span>

            </div>

            <p className="text-gray-400 text-sm mb-6">

              {plan.description}

            </p>

            {/* Plan Price */}

            <div className="mb-4">

              <span
                style={{
                  color: settings.primaryColor
                }}
                className="text-3xl font-black"
              >

                Rs. {plan.price.toLocaleString('en-PK')}

              </span>

            </div>

            {/* Plan Duration */}

            <div className="flex items-center gap-2 text-gray-400 text-sm mb-6">

              <CalendarDays size={17} />

              {plan.duration} Days Membership

            </div>

            <div className="border-t border-gray-800 pt-6 mb-6 flex-1">

              <h3 className="font-semibold mb-4">
                Included Features
              </h3>

              <div className="space-y-4">

                {plan.features.map((feature, index) => (

                  <div
                    key={index}
                    className="flex items-start gap-3"
                  >

                    <Check
                      size={18}
                      className="text-green-500 shrink-0"
                    />

                    <span className="text-gray-300 text-sm wrap-break-word">

                      {feature}

                    </span>

                  </div>

                ))}

              </div>

            </div>

            {/* Assigned Members */}

            <p className="text-gray-500 text-sm mb-5">

              {members.filter(
                member => assigned(member, plan)
              ).length} assigned members

            </p>

            {/* Action Buttons */}

            <div className="flex gap-2 mb-3">

              <button
                onClick={() => openEditModal(plan)}
                 disabled={busy || loading}
                className="flex-1 border border-gray-700 hover:bg-gray-800 rounded-lg px-4 py-3 flex items-center justify-center gap-2 cursor-pointer"
              >

                <Pencil size={17} />

                Edit

              </button>

              <button
                onClick={() => deletePlan(plan)}
                 disabled={busy || loading}
                aria-label={`Delete ${plan.name}`}
                className="bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white px-4 py-3 rounded-lg cursor-pointer"
              >

                <Trash2 size={18} />

              </button>

            </div>

            <button
              onClick={() => toggleStatus(plan.id)}
                 disabled={busy || loading}
              className={`w-full py-3 rounded-lg text-sm font-semibold cursor-pointer ${
                plan.status === 'Active'
                  ? 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
                  : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
              }`}
            >

              {plan.status === 'Active'
                ? 'Deactivate Plan'
                : 'Activate Plan'}

            </button>

          </div>

        ))}

      </div>

      {/* Empty State */}

      {!loading && !loadError && filteredPlans.length === 0 && (

        <div className="bg-[#111418] border border-gray-800 rounded-xl p-16 text-center">

          <ClipboardList
            size={50}
            className="text-gray-600 mx-auto mb-5"
          />

          <h2 className="text-xl font-bold">
            No Plans Found
          </h2>

          <p className="text-gray-500 mt-2">
            Create a new plan or change your filters
          </p>

        </div>

      )}

      {/* Add and Edit Modal */}

      {showModal && (

        <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="plan-modal-title"
            className="bg-[#111418] border border-gray-800 rounded-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto"
          >

            {/* Modal Header */}

            <div className="flex justify-between items-center p-6 border-b border-gray-800">

              <h2
                id="plan-modal-title"
                className="text-2xl font-bold"
              >

                {editingId ? 'Edit Plan' : 'Add New Plan'}

              </h2>

              <button
                onClick={closeModal}
                 disabled={busy || loading}
                aria-label="Close modal"
                className="text-gray-400 hover:text-white cursor-pointer"
              >

                <X size={24} />

              </button>

            </div>

            {/* Modal Form */}

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-5"
            >

              <label className="block">

                <span className="block text-gray-300 mb-2">
                  Plan Name
                </span>

                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                   disabled={busy || loading}
                  placeholder="Example: Gold Membership"
                  className={inputStyle}
                  required
                />

              </label>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                <label className="block">

                  <span className="block text-gray-300 mb-2">
                    Price (PKR)
                  </span>

                  <input
                    type="number"
                    name="price"
                    min="1"
                    step="0.01"
                    value={formData.price}
                    onChange={handleChange}
                   disabled={busy || loading}
                    placeholder="2500"
                    className={inputStyle}
                    required
                  />

                </label>

                <label className="block">

                  <span className="block text-gray-300 mb-2">
                    Duration (Days)
                  </span>

                  <input
                    type="number"
                    name="duration"
                    min="1"
                    step="1"
                    value={formData.duration}
                    onChange={handleChange}
                   disabled={busy || loading}
                    className={inputStyle}
                    required
                  />

                </label>

              </div>

              <label className="block">

                <span className="block text-gray-300 mb-2">
                  Description
                </span>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                   disabled={busy || loading}
                  rows={2}
                  placeholder="Write a short plan description"
                  className={inputStyle}
                />

              </label>

              <label className="block">

                <span className="block text-gray-300 mb-2">
                  Plan Features
                </span>

                <textarea
                  name="features"
                  value={formData.features}
                  onChange={handleChange}
                   disabled={busy || loading}
                  rows={5}
                  placeholder={'Gym Access\nLocker Access\nTrainer Guidance'}
                  className={inputStyle}
                  required
                />

                <span className="block text-gray-500 text-xs mt-2">

                  Write each feature on a separate line.

                </span>

              </label>

              <label className="block">

                <span className="block text-gray-300 mb-2">
                  Plan Status
                </span>

                <select
                  name="status"
                  value={formData.status}
                  onChange={handleChange}
                   disabled={busy || loading}
                  className={inputStyle}
                >

                  <option value="Active">Active</option>

                  <option value="Inactive">Inactive</option>

                </select>

              </label>

              <label className="flex items-center gap-3 cursor-pointer">

                <input
                  type="checkbox"
                  name="popular"
                  checked={formData.popular}
                  onChange={handleChange}
                   disabled={busy || loading}
                  className="w-5 h-5 accent-orange-500"
                />

                Mark as Most Popular

              </label>

              {error && (

                <div
                  role="alert"
                  className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg p-3 text-sm"
                >

                  {error}

                </div>

              )}

              {/* Modal Buttons */}

              <div className="flex gap-4 pt-4">

                <button
                  type="button"
                  onClick={closeModal}
                 disabled={busy || loading}
                  className="flex-1 border border-gray-700 hover:bg-gray-800 rounded-lg py-3 cursor-pointer"
                >

                  Cancel

                </button>

                <button
                  type="submit"
                 disabled={busy || loading}
                  style={{
                    backgroundColor: settings.primaryColor
                  }}
                  className="flex-1 text-white font-semibold rounded-lg py-3 cursor-pointer hover:opacity-90"
                >

                  {busy ? 'Saving...' : editingId ? 'Update Plan' : 'Create Plan'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>

  )

}

export default PlansManagement
