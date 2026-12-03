
import React, { useState, useRef, useEffect } from 'react'

import {
  Users,
  UserCheck,
  UserX,
  UserRound,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  RefreshCw,
  Mail,
  Phone,
  Award,
  Clock,
  UploadCloud,
  ImagePlus,
  LoaderCircle
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useGymData } from '../context/GymDataContext'
import api from '../api/axios'

export const initialTrainers = []

const emptyForm = {
  name: '',
  specialization: '',
  experience: '',
  email: '',
  phone: '',
  image: '',
  availability: '',
  status: 'Available'
}

const allowedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

const maxImageSize = 5 * 1024 * 1024


function TrainersManagement() {

  const { settings } = useGym()

  const {
    trainers,
    refreshData,
    loading,
    error: loadError
  } = useGymData()

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')
  const [showModal, setShowModal] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [formData, setFormData] = useState(emptyForm)

  const [selectedImage, setSelectedImage] = useState(null)
  const [imagePreview, setImagePreview] = useState('')
  const [dragging, setDragging] = useState(false)

  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)
  const [notice, setNotice] = useState('')
  const [actionError, setActionError] = useState('')

  const lock = useRef(false)
  const fileInputRef = useRef(null)

  const primaryColor = settings.primaryColor


  // Image Preview

  useEffect(() => {

    if (!selectedImage) {

      setImagePreview('')
      return

    }

    const previewUrl = URL.createObjectURL(selectedImage)

    setImagePreview(previewUrl)

    return () => {

      URL.revokeObjectURL(previewUrl)

    }

  }, [selectedImage])


  // Statistics

  const availableTrainers = trainers.filter(
    trainer => trainer.status === 'Available'
  ).length

  const unavailableTrainers = trainers.filter(
    trainer => trainer.status === 'Unavailable'
  ).length

  const stats = [
    {
      title: 'Total Trainers',
      value: trainers.length,
      icon: Users,
      color: 'text-orange-500',
      background: 'bg-orange-500/10'
    },
    {
      title: 'Available Trainers',
      value: availableTrainers,
      icon: UserCheck,
      color: 'text-green-500',
      background: 'bg-green-500/10'
    },
    {
      title: 'Unavailable Trainers',
      value: unavailableTrainers,
      icon: UserX,
      color: 'text-red-500',
      background: 'bg-red-500/10'
    }
  ]


  // Search and Filter

  const filteredTrainers = trainers.filter(trainer => {

    const query = search.trim().toLowerCase()

    const matchesSearch =
      trainer.name.toLowerCase().includes(query) ||
      trainer.specialization.toLowerCase().includes(query) ||
      String(trainer.id || trainer._id)
        .toLowerCase()
        .includes(query)

    const matchesStatus =
      statusFilter === 'All' ||
      trainer.status === statusFilter

    return matchesSearch && matchesStatus

  })


  // Reset Image Selection

  function resetImageSelection() {

    setSelectedImage(null)
    setImagePreview('')
    setDragging(false)

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }

  }


  // Open Add Trainer Modal

  function openAddModal() {

    if (lock.current) return

    setEditingId(null)
    setFormData({ ...emptyForm })
    resetImageSelection()
    setError('')
    setShowModal(true)

  }


  // Open Edit Trainer Modal

  function openEditModal(trainer) {

    if (lock.current) return

    setEditingId(trainer.id || trainer._id)

    setFormData({
      name: trainer.name || '',
      specialization: trainer.specialization || '',
      experience: String(trainer.experience),
      email: trainer.email || '',
      phone: trainer.phone || '',
      image: trainer.image || '',
      availability: trainer.availability || '',
      status: trainer.status || 'Available'
    })

    resetImageSelection()
    setError('')
    setShowModal(true)

  }


  // Close Modal

  function closeModal() {

    if (lock.current) return

    setShowModal(false)
    setEditingId(null)
    setError('')
    setFormData({ ...emptyForm })

    resetImageSelection()

  }


  // Handle Input Changes

  function handleChange(e) {

    const { name, value } = e.target

    setFormData(prev => ({
      ...prev,
      [name]: value
    }))

    setError('')

  }


  // Validate and Select Image

  function selectImage(file) {

    if (!file || lock.current) return

    setError('')

    if (!allowedImageTypes.includes(file.type)) {

      setError('Only JPG, PNG and WEBP images are allowed.')

      return

    }

    if (file.size > maxImageSize) {

      setError('Image size must not exceed 5 MB.')

      return

    }

    if (file.size === 0) {

      setError('The selected image is empty.')

      return

    }

    setSelectedImage(file)

  }


  // Handle File Input

  function handleImageChange(e) {

    const file = e.target.files?.[0]

    selectImage(file)

    e.target.value = ''

  }


  // Drag and Drop

  function handleDragOver(e) {

    e.preventDefault()

    if (!saving) {
      setDragging(true)
    }

  }


  function handleDragLeave(e) {

    e.preventDefault()

    if (!e.currentTarget.contains(e.relatedTarget)) {
      setDragging(false)
    }

  }


  function handleDrop(e) {

    e.preventDefault()

    setDragging(false)

    if (lock.current) return

    const files = e.dataTransfer.files

    if (files.length !== 1) {

      setError('Please select only one trainer image.')

      return

    }

    selectImage(files[0])

  }


  // Remove Trainer Photo

  function removeImage() {

    if (lock.current) return

    resetImageSelection()

    setFormData(prev => ({
      ...prev,
      image: ''
    }))

    setError('')

  }


  // Save Trainer

  async function handleSubmit(e) {

    e.preventDefault()

    if (lock.current || loading) return

    setError('')

    const name = formData.name.trim()
    const specialization = formData.specialization.trim()
    const experience = Number(formData.experience)
    const email = formData.email.trim().toLowerCase()
    const phone = formData.phone.trim()
    const availability = formData.availability.trim()

    if (name.length < 3 || name.length > 100) {

      setError('Name must contain 3 to 100 characters.')

      return

    }

    if (!specialization || specialization.length > 100) {

      setError('Please enter a valid specialization.')

      return

    }

    if (
      formData.experience.trim() === '' ||
      !Number.isInteger(experience) ||
      experience < 0 ||
      experience > 70
    ) {

      setError('Experience must be between 0 and 70 years.')

      return

    }

    if (!availability || availability.length > 200) {

      setError('Please enter valid working hours.')

      return

    }

    if (
      email &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {

      setError('Please enter a valid email address.')

      return

    }

    if (
      phone &&
      !/^\+?\d{7,15}$/.test(
        phone.replace(/[\s-]/g, '')
      )
    ) {

      setError('Please enter a valid phone number.')

      return

    }

    const duplicateEmail = trainers.some(trainer =>

      email &&
      (trainer.email || '').toLowerCase() === email &&
      (trainer.id || trainer._id) !== editingId

    )

    if (duplicateEmail) {

      setError('A trainer with this email already exists.')

      return

    }

    if (
      selectedImage &&
      (
        !allowedImageTypes.includes(selectedImage.type) ||
        selectedImage.size > maxImageSize
      )
    ) {

      setError('Please select a valid image under 5 MB.')

      return

    }


    // Create Multipart FormData

    const payload = new FormData()

    payload.append('name', name)
    payload.append('specialization', specialization)
    payload.append('experience', String(experience))
    payload.append('email', email)
    payload.append('phone', phone)
    payload.append('availability', availability)
    payload.append('status', formData.status)


    // New Image or Existing Image

    if (selectedImage) {

      payload.append('image', selectedImage)

    } else {

      payload.append('image', formData.image || '')

    }


    // Upload Trainer to Backend

    const config = {
      headers: {
        'Content-Type': 'multipart/form-data'
      },
      timeout: 120000
    }

    const success = await runAction(

      () => editingId

        ? api.put(
            `/trainers/${editingId}`,
            payload,
            config
          )

        : api.post(
            '/trainers',
            payload,
            config
          ),

      editingId
        ? 'Trainer updated successfully.'
        : 'Trainer created successfully.',

      true

    )

    if (success) {

      closeModal()

    }

  }


  // Run Backend Action

  async function runAction(
    action,
    message,
    inModal = false
  ) {

    if (lock.current || loading) return false

    lock.current = true

    setSaving(true)
    setNotice('')
    setActionError('')
    setError('')

    try {

      const res = await action()

      if (!res.data.success) {

        throw new Error(
          res.data.message || 'Request failed'
        )

      }

      let refreshed = false

      try {

        refreshed = await refreshData()

      } catch {

        refreshed = false

      }

      setNotice(

        refreshed

          ? message

          : `${message} Refresh the list to see the changes.`

      )

      return true

    } catch (err) {

      const text =
        err.response?.data?.message ||
        err.message ||
        'Request failed'

      if (inModal) {

        setError(text)

      } else {

        setActionError(text)

      }

      return false

    } finally {

      lock.current = false

      setSaving(false)

    }

  }


  // Toggle Trainer Status

  async function toggleStatus(id) {

    const trainer = trainers.find(
      item => (item.id || item._id) === id
    )

    if (!trainer) return

    await runAction(

      () => api.put(`/trainers/${id}`, {

        status: trainer.status === 'Available'
          ? 'Unavailable'
          : 'Available'

      }),

      'Trainer availability updated.'

    )

  }


  // Delete Trainer

  async function deleteTrainer(trainer) {

    if (
      trainer.status !== 'Unavailable' ||
      lock.current ||
      loading
    ) return

    if (
      !window.confirm(
        `Are you sure you want to delete ${trainer.name}?`
      )
    ) return

    await runAction(

      () => api.delete(
        `/trainers/${trainer.id || trainer._id}`
      ),

      'Trainer deleted successfully.'

    )

  }


  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-800 rounded-lg px-4 py-3 outline-none focus:border-orange-500 disabled:opacity-50'

  const currentPreview =
    selectedImage ? imagePreview : formData.image


  return (

    <div className="p-4 md:p-8">

      {/* Page Heading */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">

        <div>

          <h1 className="text-3xl font-bold">

            Trainers Management

          </h1>

          <p className="text-gray-400 mt-2">

            Manage your professional training team

          </p>

        </div>

        <button
          disabled={saving || loading}
          onClick={openAddModal}
          style={{
            backgroundColor: primaryColor
          }}
          className="text-white px-5 py-3 rounded-lg font-semibold flex items-center justify-center gap-2 cursor-pointer hover:opacity-90 disabled:opacity-50"
        >

          <Plus size={20} />

          Add New Trainer

        </button>

      </div>


      {/* Refresh Button */}

      <button
        type="button"
        disabled={saving || loading}
        onClick={() => refreshData()}
        className="mb-4 flex items-center gap-2 border border-gray-700 rounded-lg px-4 py-3 disabled:opacity-50"
      >

        <RefreshCw
          size={18}
          className={loading ? 'animate-spin' : ''}
        />

        Refresh Trainers

      </button>


      {/* Status Messages */}

      {loading && (

        <p
          role="status"
          className="text-gray-400 mb-4"
        >

          Loading trainers...

        </p>

      )}

      {(loadError || actionError) && (

        <p
          role="alert"
          className="text-red-400 mb-4"
        >

          {actionError || loadError}

        </p>

      )}

      {notice && (

        <p
          role="status"
          className="text-green-400 mb-4"
        >

          {notice}

        </p>

      )}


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
            placeholder="Search trainers..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full bg-[#111418] border border-gray-800 rounded-lg pl-12 pr-4 py-3 outline-none focus:border-orange-500"
          />

        </div>

        <select
          value={statusFilter}
          onChange={e => setStatusFilter(e.target.value)}
          aria-label="Filter trainer status"
          className="bg-[#111418] border border-gray-800 rounded-lg px-5 py-3 outline-none cursor-pointer"
        >

          <option value="All">

            All Trainers

          </option>

          <option value="Available">

            Available

          </option>

          <option value="Unavailable">

            Unavailable

          </option>

        </select>

      </div>


      {/* Trainer Cards */}

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">

        {filteredTrainers.map(trainer => (

          <div
            key={trainer.id || trainer._id}
            className="bg-[#111418] border border-gray-800 rounded-2xl overflow-hidden flex flex-col group"
          >

            {/* Trainer Image */}

            <div className="relative h-64 overflow-hidden bg-[#090b0e]">

              <div className="absolute inset-0 flex items-center justify-center">

                <UserRound
                  size={80}
                  className="text-gray-700"
                />

              </div>

              {trainer.image && (

                <img
                  key={trainer.image}
                  src={trainer.image}
                  alt={trainer.name}
                  loading="lazy"
                  onError={e => {
                    e.currentTarget.style.display = 'none'
                  }}
                  className="relative w-full h-full object-cover object-top group-hover:scale-105 transition-transform duration-500"
                />

              )}

              <div className="absolute inset-0 bg-linear-to-t from-black/90 via-transparent to-transparent" />


              {/* Availability Badge */}

              <div className={`absolute top-4 right-4 px-3 py-1.5 rounded-full text-xs font-semibold ${
                trainer.status === 'Available'
                  ? 'bg-green-500 text-white'
                  : 'bg-red-500 text-white'
              }`}>

                {trainer.status}

              </div>


              {/* Trainer Name */}

              <div className="absolute bottom-0 left-0 p-5">

                <h2 className="text-2xl font-bold">

                  {trainer.name}

                </h2>

                <p
                  style={{
                    color: primaryColor
                  }}
                  className="font-semibold mt-1"
                >

                  {trainer.specialization}

                </p>

              </div>

            </div>


            {/* Trainer Information */}

            <div className="p-5 flex-1 flex flex-col">

              <div className="space-y-4 mb-6 flex-1">

                <div className="flex items-center gap-3">

                  <Award
                    size={19}
                    className="text-orange-500 shrink-0"
                  />

                  <span className="text-gray-300 text-sm">

                    {trainer.experience} Years Experience

                  </span>

                </div>

                <div className="flex items-center gap-3">

                  <Mail
                    size={19}
                    className="text-orange-500 shrink-0"
                  />

                  <span className="text-gray-300 text-sm wrap-break-word min-w-0">

                    {trainer.email || 'No email provided'}

                  </span>

                </div>

                <div className="flex items-center gap-3">

                  <Phone
                    size={19}
                    className="text-orange-500 shrink-0"
                  />

                  <span className="text-gray-300 text-sm">

                    {trainer.phone || 'No phone provided'}

                  </span>

                </div>

                <div className="flex items-center gap-3">

                  <Clock
                    size={19}
                    className="text-orange-500 shrink-0"
                  />

                  <span className="text-gray-300 text-sm">

                    {trainer.availability || 'Schedule not set'}

                  </span>

                </div>

              </div>


              {/* Action Buttons */}

              <div className="border-t border-gray-800 pt-5">

                <div className="flex gap-3 mb-3">

                  <button
                    disabled={saving || loading}
                    onClick={() => openEditModal(trainer)}
                    className="flex-1 border border-gray-700 hover:bg-gray-800 rounded-lg py-3 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                  >

                    <Pencil size={17} />

                    Edit Profile

                  </button>

                  <button
                    disabled={
                      saving ||
                      loading ||
                      trainer.status !== 'Unavailable'
                    }
                    title="Mark unavailable before deleting"
                    onClick={() => deleteTrainer(trainer)}
                    aria-label={`Delete ${trainer.name}`}
                    className="bg-red-500/10 text-red-400 hover:bg-red-500 hover:text-white px-4 rounded-lg cursor-pointer disabled:opacity-30"
                  >

                    <Trash2 size={19} />

                  </button>

                </div>

                <button
                  disabled={saving || loading}
                  onClick={() => toggleStatus(
                    trainer.id || trainer._id
                  )}
                  className={`w-full py-3 rounded-lg text-sm font-semibold cursor-pointer disabled:opacity-50 ${
                    trainer.status === 'Available'
                      ? 'bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20'
                      : 'bg-green-500/10 text-green-400 hover:bg-green-500/20'
                  }`}
                >

                  {trainer.status === 'Available'
                    ? 'Mark as Unavailable'
                    : 'Mark as Available'}

                </button>

              </div>

            </div>

          </div>

        ))}

      </div>


      {/* Empty State */}

      {!loading && !loadError && filteredTrainers.length === 0 && (

        <div className="bg-[#111418] border border-gray-800 rounded-xl p-16 text-center">

          <Users
            size={50}
            className="text-gray-600 mx-auto mb-5"
          />

          <h2 className="text-xl font-bold">

            No Trainers Found

          </h2>

          <p className="text-gray-500 mt-2">

            Add a trainer or change your filters

          </p>

        </div>

      )}


      {/* Add and Edit Trainer Modal */}

      {showModal && (

        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="trainer-modal-title"
            className="bg-[#111418] border border-gray-800 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
          >


            {/* Modal Header */}

            <div className="flex items-center justify-between p-6 border-b border-gray-800">

              <h2
                id="trainer-modal-title"
                className="text-2xl font-bold"
              >

                {editingId
                  ? 'Edit Trainer Profile'
                  : 'Add New Trainer'}

              </h2>

              <button
                type="button"
                onClick={closeModal}
                disabled={saving}
                aria-label="Close modal"
                className="text-gray-400 hover:text-white cursor-pointer disabled:opacity-50"
              >

                <X size={24} />

              </button>

            </div>


            {/* Trainer Form */}

            <form
              onSubmit={handleSubmit}
              className="p-6 space-y-5"
            >


              {/* Trainer Photo Upload */}

              <div>

                <label
                  htmlFor="trainer-image"
                  className="block text-gray-300 font-medium mb-3"
                >

                  Trainer Photo

                </label>

                <input
                  id="trainer-image"
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleImageChange}
                  disabled={saving}
                  className="sr-only"
                />

                <div
                  onDragOver={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                  style={{
                    borderColor: dragging
                      ? primaryColor
                      : undefined
                  }}
                  className={`relative border-2 border-dashed rounded-2xl p-5 transition-colors ${
                    dragging
                      ? 'bg-orange-500/10'
                      : 'border-gray-700 bg-[#090b0e]'
                  }`}
                >

                  {currentPreview ? (

                    <div className="flex flex-col sm:flex-row items-center gap-5">

                      {/* Image Preview */}

                      <div className="relative w-36 h-36 shrink-0 rounded-xl overflow-hidden border border-gray-700">

                        <img
                          key={currentPreview}
                          src={currentPreview}
                          alt="Trainer photo preview"
                          className="w-full h-full object-cover"
                        />

                      </div>

                      <div className="flex-1 min-w-0 text-center sm:text-left">

                        <h3 className="font-semibold text-white">

                          Trainer Photo Preview

                        </h3>

                        {selectedImage ? (

                          <>

                            <p className="text-gray-400 text-sm mt-2 wrap-break-word">

                              {selectedImage.name}

                            </p>

                            <p className="text-gray-500 text-xs mt-1">

                              {(selectedImage.size / 1024 / 1024).toFixed(2)} MB

                            </p>

                            <p className="text-green-400 text-xs mt-2">

                              Ready to upload

                            </p>

                          </>

                        ) : (

                          <p className="text-gray-400 text-sm mt-2">

                            Current trainer photo

                          </p>

                        )}

                        <div className="flex flex-wrap justify-center sm:justify-start gap-3 mt-4">

                          <button
                            type="button"
                            disabled={saving}
                            onClick={() => fileInputRef.current?.click()}
                            style={{
                              backgroundColor: primaryColor
                            }}
                            className="flex items-center gap-2 text-white text-sm font-medium px-4 py-2 rounded-lg cursor-pointer disabled:opacity-50"
                          >

                            <ImagePlus size={17} />

                            Replace

                          </button>

                          <button
                            type="button"
                            disabled={saving}
                            onClick={removeImage}
                            className="flex items-center gap-2 bg-red-500/10 text-red-400 text-sm font-medium px-4 py-2 rounded-lg hover:bg-red-500/20 cursor-pointer disabled:opacity-50"
                          >

                            <Trash2 size={17} />

                            Remove

                          </button>

                        </div>

                      </div>

                    </div>

                  ) : (

                    <div className="flex flex-col items-center text-center py-5">

                      <div
                        style={{
                          color: primaryColor,
                          backgroundColor: `${primaryColor}15`
                        }}
                        className="w-16 h-16 rounded-2xl flex items-center justify-center mb-4"
                      >

                        <UploadCloud size={32} />

                      </div>

                      <h3 className="text-lg font-semibold">

                        Drag & Drop Trainer Image

                      </h3>

                      <p className="text-gray-400 text-sm mt-2">

                        Or browse files from your computer

                      </p>

                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => fileInputRef.current?.click()}
                        style={{
                          backgroundColor: primaryColor
                        }}
                        className="flex items-center gap-2 px-5 py-3 rounded-lg font-semibold text-white mt-5 cursor-pointer hover:opacity-90 disabled:opacity-50"
                      >

                        <ImagePlus size={19} />

                        Browse Image

                      </button>

                      <p className="text-gray-500 text-xs mt-4">

                        JPG, PNG, WEBP — Maximum 5 MB

                      </p>

                    </div>

                  )}

                </div>

                <p className="text-gray-500 text-xs mt-3">

                  Upload a clear trainer photo. The image will be saved to Cloudinary when you submit the form.

                </p>

              </div>


              {/* Personal Information */}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">

                <label className="block">

                  <span className="block text-gray-300 mb-2">

                    Full Name

                  </span>

                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    disabled={saving}
                    onChange={handleChange}
                    placeholder="Trainer name"
                    minLength={3}
                    maxLength={100}
                    className={inputStyle}
                    required
                  />

                </label>

                <label className="block">

                  <span className="block text-gray-300 mb-2">

                    Specialization

                  </span>

                  <input
                    type="text"
                    name="specialization"
                    value={formData.specialization}
                    disabled={saving}
                    onChange={handleChange}
                    placeholder="Example: Fitness Coach"
                    maxLength={100}
                    className={inputStyle}
                    required
                  />

                </label>

                <label className="block">

                  <span className="block text-gray-300 mb-2">

                    Experience (Years)

                  </span>

                  <input
                    type="number"
                    name="experience"
                    min="0"
                    max="70"
                    step="1"
                    value={formData.experience}
                    disabled={saving}
                    onChange={handleChange}
                    placeholder="5"
                    className={inputStyle}
                    required
                  />

                </label>

                <label className="block">

                  <span className="block text-gray-300 mb-2">

                    Phone Number

                  </span>

                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    disabled={saving}
                    onChange={handleChange}
                    placeholder="+92 3XX XXXXXXX"
                    className={inputStyle}
                  />

                </label>

                <label className="block sm:col-span-2">

                  <span className="block text-gray-300 mb-2">

                    Email Address

                  </span>

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    disabled={saving}
                    onChange={handleChange}
                    placeholder="trainer@example.com"
                    maxLength={254}
                    className={inputStyle}
                  />

                </label>

                <label className="block sm:col-span-2">

                  <span className="block text-gray-300 mb-2">

                    Availability / Working Hours

                  </span>

                  <input
                    type="text"
                    name="availability"
                    value={formData.availability}
                    disabled={saving}
                    onChange={handleChange}
                    placeholder="06:00 AM - 12:00 PM"
                    maxLength={200}
                    className={inputStyle}
                    required
                  />

                </label>

                <label className="block sm:col-span-2">

                  <span className="block text-gray-300 mb-2">

                    Trainer Status

                  </span>

                  <select
                    name="status"
                    value={formData.status}
                    disabled={saving}
                    onChange={handleChange}
                    className={inputStyle}
                  >

                    <option value="Available">

                      Available

                    </option>

                    <option value="Unavailable">

                      Unavailable

                    </option>

                  </select>

                </label>

              </div>


              {/* Error Message */}

              {error && (

                <div
                  role="alert"
                  className="bg-red-500/10 border border-red-500/20 text-red-400 rounded-lg p-3 text-sm"
                >

                  {error}

                </div>

              )}


              {/* Upload Loading State */}

              {saving && (

                <div
                  role="status"
                  className="flex items-center gap-3 bg-orange-500/10 border border-orange-500/20 rounded-lg p-4"
                >

                  <LoaderCircle
                    size={22}
                    className="animate-spin text-orange-500 shrink-0"
                  />

                  <div>

                    <p className="text-orange-400 font-medium text-sm">

                      {selectedImage
                        ? 'Uploading image and saving trainer...'
                        : 'Saving trainer details...'}

                    </p>

                    <p className="text-gray-400 text-xs mt-1">

                      Please wait until the process completes.

                    </p>

                  </div>

                </div>

              )}


              {/* Form Buttons */}

              <div className="flex gap-4 pt-4">

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={saving}
                  className="flex-1 border border-gray-700 hover:bg-gray-800 rounded-lg py-3 cursor-pointer disabled:opacity-50"
                >

                  Cancel

                </button>

                <button
                  type="submit"
                  disabled={saving || loading}
                  style={{
                    backgroundColor: primaryColor
                  }}
                  className="flex-1 text-white font-semibold rounded-lg py-3 cursor-pointer hover:opacity-90 disabled:opacity-50 flex items-center justify-center gap-2"
                >

                  {saving && (

                    <LoaderCircle
                      size={19}
                      className="animate-spin"
                    />

                  )}

                  {saving
                    ? 'Saving...'
                    : editingId
                      ? 'Update Trainer'
                      : 'Create Trainer'}

                </button>

              </div>

            </form>

          </div>

        </div>

      )}

    </div>

  )

}

export default TrainersManagement
