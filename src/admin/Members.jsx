import React, { useState } from 'react'

import {
  Users,
  UserCheck,
  UserX,
  Clock,
  Plus,
  Search,
  Pencil,
  Trash2,
  X
} from 'lucide-react'

import { useGym } from '../context/GymContext'

import api from '../api/axios'
import { useGymData } from '../context/GymDataContext'

export const initialMembers = []

function Members() {

  const { members, plans, refreshData, loading, error: loadError } = useGymData()
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')

  const { settings } = useGym()

  const primaryColor = settings.primaryColor

  const [search, setSearch] = useState('')

  const [statusFilter, setStatusFilter] = useState('All')

  const [planFilter, setPlanFilter] = useState('All')

  const [showModal, setShowModal] = useState(false)

  const [editingId, setEditingId] = useState(null)

  const [error, setError] = useState('')

  function getToday() {

    const today = new Date()

    return [
      today.getFullYear(),
      String(today.getMonth() + 1).padStart(2, '0'),
      String(today.getDate()).padStart(2, '0')
    ].join('-')

  }

  function emptyForm() {

    return {
      name: '',
      email: '',
      phone: '',
      plan: '',
      joining: getToday(),
      expiry: '',
      status: 'Pending'
    }

  }

  const [formData, setFormData] = useState(emptyForm)

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 outline-none text-white focus:border-(--gym-primary)'

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5'

  function getMemberStatus(member) {

    return member.status

  }

  const stats = [
    {
      title: 'Total Members',
      value: members.length,
      icon: Users,
      color: primaryColor
    },
    {
      title: 'Active Members',
      value: members.filter(
        member => getMemberStatus(member) === 'Active'
      ).length,
      icon: UserCheck,
      color: '#22c55e'
    },
    {
      title: 'Expired Members',
      value: members.filter(
        member => getMemberStatus(member) === 'Expired'
      ).length,
      icon: UserX,
      color: '#ef4444'
    },
    {
      title: 'Pending Members',
      value: members.filter(
        member => getMemberStatus(member) === 'Pending'
      ).length,
      icon: Clock,
      color: '#eab308'
    }
  ]

  const planNames = [
    ...new Set([
      ...plans.map(plan => plan.name),
      ...members.map(member => member.plan)
    ])
  ]

  const filteredMembers = members.filter(member => {

    const query = search.toLowerCase()

    const matchesSearch =
      member.name.toLowerCase().includes(query) ||
      member.email.toLowerCase().includes(query) ||
      member.id.toLowerCase().includes(query)

    const matchesStatus =
      statusFilter === 'All' ||
      getMemberStatus(member) === statusFilter

    const matchesPlan =
      planFilter === 'All' ||
      member.plan === planFilter

    return matchesSearch && matchesStatus && matchesPlan

  })

  // Open Add Member Form

  function handleAdd() {

    setEditingId(null)

    setFormData(emptyForm())

    setError('')

    setShowModal(true)

  }

  // Open Edit Member Form

  function handleEdit(member) {

    setEditingId(member.id)

    setFormData({
      name: member.name,
      email: member.email,
      phone: member.phone || '',
      plan: member.plan,
      joining: member.joining,
      expiry: member.expiry,
      status: getMemberStatus(member)
    })

    setError('')

    setShowModal(true)

  }

  // Handle Form Inputs

  function handleChange(e) {

    const { name, value } = e.target

    setFormData(previous => ({ ...previous, [name]: value }))

  }

  async function handleSubmit(e) {
    e.preventDefault()
    if (saving) return
    setError('')
    setNotice('')
    const name = formData.name.trim()
    const phone = formData.phone.trim()
    if (name.length < 3) {
      setError('Please enter a valid member name.')
      return
    }
    const selectedPlan = plans.find(plan => plan.name === formData.plan && plan.status === 'Active')
    if (!editingId && !selectedPlan) {
      setError('Please select an available membership plan.')
      return
    }
    setSaving(true)
    try {
      const res = editingId
        ? await api.put(`/members/${editingId}`, { name, phone })
        : await api.post('/members', {
            name,
            email: formData.email.trim().toLowerCase(),
            phone,
            plan: selectedPlan._id || selectedPlan.id
          })
      if (!res.data.success) throw new Error(res.data.message || 'Unable to save member')
      setShowModal(false)
      setNotice(await refreshData() ? 'Member saved successfully.' : 'Member saved. Refresh the list to see changes.')
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Unable to save member.')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id) {
    if (saving || !window.confirm('Delete this member? Only eligible offline pending members can be deleted.')) return
    setSaving(true)
    setNotice('')
    try {
      const res = await api.delete(`/members/${id}`)
      if (!res.data.success) throw new Error(res.data.message || 'Unable to delete member')
      setNotice(await refreshData() ? 'Member deleted.' : 'Member deleted. Refresh the list.')
    } catch (err) {
      setNotice(err.response?.data?.message || err.message || 'Unable to delete member.')
    } finally {
      setSaving(false)
    }
  }

  function statusStyle(status) {

    if (status === 'Active') {

      return 'bg-green-500/10 text-green-400'

    }

    if (status === 'Expired') {

      return 'bg-red-500/10 text-red-400'

    }

    return 'bg-yellow-500/10 text-yellow-400'

  }

  return (
    <div className="space-y-6">

      {/* Heading */}

      <div className="flex flex-wrap justify-between items-center gap-4">

        <div>

          <h1 className="text-3xl font-bold">

            Members Management

          </h1>

          <p className="text-gray-400 mt-2">

            Manage gym members and memberships.

          </p>

        </div>

        <button
          disabled={saving || loading}
          onClick={handleAdd}
          className="flex items-center gap-2 px-5 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90"
          style={{ backgroundColor: primaryColor }}
        >

          <Plus size={20} />

          Add Member

        </button>

      </div>

      {loadError && <p className="text-red-400">{loadError}</p>}
      {notice && <p role="status" className="text-gray-300">{notice}</p>}
      <button type="button" disabled={loading || saving} onClick={refreshData} className="border border-gray-700 rounded-lg px-4 py-2 disabled:opacity-50">{loading ? 'Loading members...' : 'Refresh Members'}</button>

      {/* Statistics */}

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

      {/* Search and Filters */}

      <div className={`${cardStyle} flex flex-col lg:flex-row gap-4`}>

        <div className="relative flex-1">

          <Search
            size={20}
            className="absolute left-3 top-3.5 text-gray-400"
          />

          <input
            type="text"
            placeholder="Search members..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className={`${inputStyle} pl-10`}
          />

        </div>

        <select
          value={planFilter}
          onChange={e => setPlanFilter(e.target.value)}
          className={`${inputStyle} lg:w-48`}
        >

          <option value="All">

            All Plans

          </option>

          {planNames.map(plan => (

            <option
              key={plan}
              value={plan}
            >

              {plan}

            </option>

          ))}

        </select>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          className={`${inputStyle} lg:w-48`}
        >

          <option value="All">All Status</option>

          <option value="Active">Active</option>

          <option value="Expired">Expired</option>

          <option value="Pending">Pending</option>

        </select>

      </div>

      {/* Members Table */}

      <div className={cardStyle}>

        <h2 className="text-xl font-bold mb-5">

          All Members

        </h2>

        <div className="overflow-x-auto">

          <table className="w-full text-sm whitespace-nowrap">

            <thead className="border-b border-gray-800 text-gray-400">

              <tr>

                {[
                  'Member ID',
                  'Name',
                  'Contact',
                  'Plan',
                  'Joining Date',
                  'Expiry Date',
                  'Status',
                  'Actions'
                ].map(title => (

                  <th
                    key={title}
                    className="text-left p-3"
                  >

                    {title}

                  </th>

                ))}

              </tr>

            </thead>

            <tbody>

              {filteredMembers.map(member => (

                <tr
                  key={member.id}
                  className="border-b border-gray-800 hover:bg-white/5"
                >

                  <td className="p-3">

                    {member.id}

                  </td>

                  <td className="p-3">

                    <div className="flex items-center gap-3">

                      <div
                        className="w-10 h-10 rounded-full flex items-center justify-center font-bold"
                        style={{
                          backgroundColor: `${primaryColor}20`,
                          color: primaryColor
                        }}
                      >

                        {member.name.charAt(0).toUpperCase()}

                      </div>

                      <span className="font-semibold">

                        {member.name}

                      </span>

                    </div>

                  </td>

                  <td className="p-3">

                    <p>{member.email}</p>

                    <p className="text-gray-500 text-xs mt-1">

                      {member.phone || 'No phone'}

                    </p>

                  </td>

                  <td className="p-3">

                    <span style={{ color: primaryColor }}>

                      {member.plan}

                    </span>

                  </td>

                  <td className="p-3">

                    {member.joining}

                  </td>

                  <td className="p-3">

                    {member.expiry}

                  </td>

                  <td className="p-3">

                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${statusStyle(
                        getMemberStatus(member)
                      )}`}
                    >

                      {getMemberStatus(member)}

                    </span>

                  </td>

                  <td className="p-3">

                    <div className="flex items-center gap-2">

                      <button
                        title="Edit member"
                        disabled={saving || loading}
                        onClick={() => handleEdit(member)}
                        className="p-2 rounded-lg bg-blue-500/10 text-blue-400 cursor-pointer"
                      >

                        <Pencil size={17} />

                      </button>

                      <button
                        title="Delete member"
                        disabled={saving || loading}
                        onClick={() => handleDelete(member.id)}
                        className="p-2 rounded-lg bg-red-500/10 text-red-400 cursor-pointer"
                      >

                        <Trash2 size={17} />

                      </button>

                    </div>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

          {!loading && !loadError && filteredMembers.length === 0 && (

            <p className="text-center text-gray-400 py-10">

              No members found.

            </p>

          )}

        </div>

      </div>

      {/* Add / Edit Member Modal */}

      {showModal && (

        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">

          <div className="bg-[#111418] border border-gray-800 rounded-2xl p-6 w-full max-w-2xl max-h-[90dvh] overflow-y-auto">

            <div className="flex items-center justify-between mb-6">

              <h2 className="text-2xl font-bold">

                {editingId ? 'Edit Member' : 'Add Member'}

              </h2>

              <button
                disabled={saving}
                  onClick={() => setShowModal(false)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >

                <X size={24} />

              </button>

            </div>

            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

                <div>

                  <label className="block text-gray-400 text-sm mb-2">

                    Full Name

                  </label>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleChange}
                    className={inputStyle}
                    placeholder="Enter full name"
                    required
                  />

                </div>

                <div>

                  <label className="block text-gray-400 text-sm mb-2">

                    Email Address

                  </label>

                  <input
                    type="email"
                    name="email"
                    readOnly={Boolean(editingId)}
                    value={formData.email}
                    onChange={handleChange}
                    className={inputStyle}
                    placeholder="Enter email"
                    required
                  />

                </div>

                <div>

                  <label className="block text-gray-400 text-sm mb-2">

                    Phone Number

                  </label>

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    className={inputStyle}
                    placeholder="Enter phone number"
                  />

                </div>

                <div>

                  <label className="block text-gray-400 text-sm mb-2">

                    Membership Plan

                  </label>

                  <select
                    name="plan"
                    disabled={Boolean(editingId)}
                    value={formData.plan}
                    onChange={handleChange}
                    className={inputStyle}
                    required
                  >

                    <option value="">

                      Select Plan

                    </option>

                    {plans
                      .filter(plan =>
                        plan.status === 'Active' ||
                        plan.name === formData.plan
                      )
                      .map(plan => (

                        <option
                          key={plan.id}
                          value={plan.name}
                        >

                          {plan.name} - Rs. {plan.price}

                        </option>

                      ))}

                  </select>

                </div>

                <div>

                  <label className="block text-gray-400 text-sm mb-2">

                    Joining Date

                  </label>

                  <input
                    type="date"
                    name="joining"
                    readOnly
                    value={formData.joining}
                    onChange={handleChange}
                    className={inputStyle}
                    required
                  />

                </div>

                <div>

                  <label className="block text-gray-400 text-sm mb-2">

                    Expiry Date

                  </label>

                  <input
                    type="date"
                    name="expiry"
                    readOnly
                    min={formData.joining}
                    value={formData.expiry}
                    onChange={handleChange}
                    className={inputStyle}
                  />

                </div>

                <div className="md:col-span-2">

                  <label className="block text-gray-400 text-sm mb-2">

                    Membership Status

                  </label>

                  <select
                    name="status"
                    disabled
                    value={formData.status}
                    onChange={handleChange}
                    className={inputStyle}
                  >

                    <option>Active</option>

                    <option>Pending</option>

                    <option>Expired</option>

                  </select>

                </div>

              </div>

              <p className="text-gray-400 text-sm">Membership status and expiry are updated by backend payment approval. New offline members start Pending.</p>

              {error && (

                <p className="text-red-400 text-sm">

                  {error}

                </p>

              )}

              <div className="flex gap-3">

                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="flex-1 border border-gray-700 rounded-lg py-3 cursor-pointer hover:bg-white/5"
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={saving || loading}
                  className="flex-1 rounded-lg py-3 font-semibold cursor-pointer hover:opacity-90"
                  style={{ backgroundColor: primaryColor }}
                >

                  {saving ? 'Saving...' : editingId ? 'Update Member' : 'Add Member'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>
  )
}

export default Members
