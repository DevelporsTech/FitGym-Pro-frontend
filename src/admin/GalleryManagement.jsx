
import React, {
  useState,
  useEffect,
  useRef,
  useCallback
} from 'react'

import {
  Images,
  ImagePlus,
  Eye,
  EyeOff,
  Plus,
  Pencil,
  Trash2,
  Search,
  X,
  UploadCloud,
  RefreshCw,
  Save,
  RotateCcw,
  LoaderCircle,
  CheckCircle,
  AlertCircle
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useToast } from '../context/ToastContext'
import api from '../api/axios'


// Image Configuration

const allowedImageTypes = [
  'image/jpeg',
  'image/png',
  'image/webp'
]

const maxImageSize = 5 * 1024 * 1024


// Empty Gallery Form

const emptyForm = {
  title: '',
  description: '',
  altText: '',
  displayOrder: 0,
  status: 'Published',
  image: ''
}


// Gallery Settings Fields

const sectionFields = [
  {
    name: 'galleryLabel',
    label: 'Section Label',
    maxLength: 100
  },
  {
    name: 'galleryHeading',
    label: 'Main Heading',
    maxLength: 100
  },
  {
    name: 'galleryHighlight',
    label: 'Highlighted Heading',
    maxLength: 100
  },
  {
    name: 'galleryDescription',
    label: 'Section Description',
    maxLength: 500
  }
]


function getSectionSettings(settings) {

  return Object.fromEntries(
    sectionFields.map(field => [
      field.name,
      settings[field.name] ?? ''
    ])
  )

}


function GalleryManagement() {

  const {
    settings,
    saveGallerySettings,
    resetGallerySettings,
    loading: settingsLoading,
    saving: settingsSaving
  } = useGym()

  const { showToast } = useToast()

  const primaryColor = settings.primaryColor


  // Gallery States

  const [gallery, setGallery] = useState([])

  const [loading, setLoading] = useState(true)

  const [loadError, setLoadError] = useState('')

  const [search, setSearch] = useState('')

  const [statusFilter, setStatusFilter] = useState('All')

  const [busy, setBusy] = useState(false)


  // Modal States

  const [showModal, setShowModal] = useState(false)

  const [editingId, setEditingId] = useState(null)

  const [formData, setFormData] = useState({
    ...emptyForm
  })

  const [selectedImage, setSelectedImage] = useState(null)

  const [imagePreview, setImagePreview] = useState('')

  const [dragging, setDragging] = useState(false)

  const [formError, setFormError] = useState('')

  const [viewImage, setViewImage] = useState(null)


  // Gallery Section Settings

  const [sectionData, setSectionData] = useState(
    () => getSectionSettings(settings)
  )

  const [sectionError, setSectionError] = useState('')

  const [sectionSaving, setSectionSaving] = useState(false)


  // References

  const fileInputRef = useRef(null)

  const actionLock = useRef(false)

  const sectionLock = useRef(false)

  const sectionDirty = useRef(false)

  const requestId = useRef(0)

  const mountedRef = useRef(false)


  // Common Styles

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5'

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary) transition disabled:opacity-50'

  const labelStyle =
    'block text-sm font-medium text-gray-300 mb-2'

  const primaryButton =
    'flex items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold text-white bg-(--gym-primary) hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed'

  const secondaryButton =
    'flex items-center justify-center gap-2 rounded-lg border border-gray-700 px-4 py-3 text-gray-300 hover:bg-white/5 transition disabled:opacity-50'


  // Fetch Gallery Images

  const fetchGallery = useCallback(async () => {

    const id = ++requestId.current

    setLoading(true)

    setLoadError('')

    try {

      const res = await api.get('/gallery/admin')

      if (
        !res.data.success ||
        !Array.isArray(res.data.gallery)
      ) {

        throw new Error(
          res.data.message || 'Unable to load gallery'
        )

      }

      if (
        mountedRef.current &&
        id === requestId.current
      ) {

        setGallery(res.data.gallery)

      }

      return res.data.gallery

    } catch (error) {

      if (
        mountedRef.current &&
        id === requestId.current
      ) {

        setLoadError(
          error.response?.data?.message ||
          error.message ||
          'Failed to load gallery images'
        )

      }

      throw error

    } finally {

      if (
        mountedRef.current &&
        id === requestId.current
      ) {

        setLoading(false)

      }

    }

  }, [])


  // Load Gallery On Mount

  useEffect(() => {

    mountedRef.current = true

    fetchGallery().catch(() => {})

    return () => {

      mountedRef.current = false

      requestId.current += 1

    }

  }, [fetchGallery])


  // Synchronize Section Settings

  useEffect(() => {

    if (!sectionDirty.current) {

      setSectionData(
        getSectionSettings(settings)
      )

    }

  }, [settings])


  // Generate Image Preview

  useEffect(() => {

    if (!selectedImage) {

      setImagePreview('')

      return

    }

    const url = URL.createObjectURL(selectedImage)

    setImagePreview(url)

    return () => {

      URL.revokeObjectURL(url)

    }

  }, [selectedImage])


  // Close Modal With Escape

  useEffect(() => {

    function handleEscape(e) {

      if (
        e.key === 'Escape' &&
        !actionLock.current
      ) {

        setShowModal(false)

        setViewImage(null)

        setSelectedImage(null)

        setDragging(false)

        setFormError('')

      }

    }

    window.addEventListener('keydown', handleEscape)

    return () => {

      window.removeEventListener(
        'keydown',
        handleEscape
      )

    }

  }, [])


  // Gallery Statistics

  const totalImages = gallery.length

  const publishedImages = gallery.filter(
    item => item.status === 'Published'
  ).length

  const hiddenImages = gallery.filter(
    item => item.status === 'Hidden'
  ).length


  // Search And Filter Gallery

  const filteredGallery = gallery.filter(item => {

    const query = search.trim().toLowerCase()

    const matchesSearch = [

      item.title,
      item.description,
      item.altText

    ].some(value =>

      String(value || '')
        .toLowerCase()
        .includes(query)

    )

    const matchesStatus =

      statusFilter === 'All' ||
      item.status === statusFilter

    return matchesSearch && matchesStatus

  }).sort((a, b) =>

    Number(a.displayOrder || 0) -
    Number(b.displayOrder || 0)

  )


  // Section Input Changes

  function handleSectionChange(e) {

    const { name, value } = e.target

    sectionDirty.current = true

    setSectionData(previous => ({
      ...previous,
      [name]: value
    }))

    setSectionError('')

  }


  // Save Gallery Section Text

  async function handleSaveSection(e) {

    e.preventDefault()

    if (
      sectionLock.current ||
      settingsSaving
    ) return

    if (!sectionData.galleryHeading.trim()) {

      setSectionError('Gallery heading is required')

      return

    }

    sectionLock.current = true

    setSectionSaving(true)

    setSectionError('')

    try {

      const saved = await saveGallerySettings(
        sectionData
      )

      sectionDirty.current = false

      setSectionData(
        getSectionSettings(saved)
      )

      showToast(
        'Gallery section updated successfully',
        'success'
      )

    } catch (error) {

      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to save gallery settings'

      setSectionError(message)

      showToast(message, 'error')

    } finally {

      sectionLock.current = false

      setSectionSaving(false)

    }

  }


  // Reset Gallery Section Text

  async function handleResetSection() {

    if (
      sectionLock.current ||
      settingsSaving
    ) return

    if (
      !window.confirm(
        'Restore the default gallery section text?'
      )
    ) return

    sectionLock.current = true

    setSectionSaving(true)

    setSectionError('')

    try {

      const saved = await resetGallerySettings()

      sectionDirty.current = false

      setSectionData(
        getSectionSettings(saved)
      )

      showToast(
        'Gallery section text restored',
        'success'
      )

    } catch (error) {

      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to reset gallery settings'

      setSectionError(message)

      showToast(message, 'error')

    } finally {

      sectionLock.current = false

      setSectionSaving(false)

    }

  }


  // Open Add Image Modal

  function openAddModal() {

    if (actionLock.current) return

    setEditingId(null)

    const nextOrder = gallery.length

      ? Math.min(
          10000,
          Math.max(
            ...gallery.map(
              item => Number(item.displayOrder || 0)
            )
          ) + 1
        )

      : 0

    setFormData({

      ...emptyForm,

      displayOrder: nextOrder

    })

    setSelectedImage(null)

    setFormError('')

    setDragging(false)

    setShowModal(true)

  }


  // Open Edit Image Modal

  function openEditModal(item) {

    if (actionLock.current) return

    setEditingId(item._id || item.id)

    setFormData({

      title: item.title || '',

      description: item.description || '',

      altText: item.altText || '',

      displayOrder: item.displayOrder ?? 0,

      status: item.status || 'Published',

      image: item.image || ''

    })

    setSelectedImage(null)

    setFormError('')

    setDragging(false)

    setShowModal(true)

  }


  // Close Image Modal

  function closeModal() {

    if (actionLock.current) return

    setShowModal(false)

    setEditingId(null)

    setSelectedImage(null)

    setDragging(false)

    setFormError('')

  }


  // Handle Image Form Changes

  function handleChange(e) {

    const { name, value } = e.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))

    setFormError('')

  }


  // Validate Selected Image

  function validateImage(file) {

    if (!file) {

      return 'Please select an image'

    }

    if (!allowedImageTypes.includes(file.type)) {

      return 'Only JPG, PNG and WEBP images are allowed'

    }

    if (file.size === 0) {

      return 'Selected image is empty'

    }

    if (file.size > maxImageSize) {

      return 'Image size must not exceed 5 MB'

    }

    return ''

  }


  // Select Image

  function selectImage(file) {

    if (
      actionLock.current ||
      !file
    ) return

    const error = validateImage(file)

    if (error) {

      setFormError(error)

      return

    }

    setSelectedImage(file)

    setFormError('')

  }


  // Handle File Input

  function handleFileChange(e) {

    const file = e.target.files?.[0]

    e.target.value = ''

    if (file) {

      selectImage(file)

    }

  }


  // Handle Drag And Drop

  function handleDrop(e) {

    e.preventDefault()

    setDragging(false)

    if (actionLock.current) return

    const files = Array.from(
      e.dataTransfer.files || []
    )

    if (files.length !== 1) {

      setFormError(
        'Please select one image at a time'
      )

      return

    }

    selectImage(files[0])

  }


  // Remove Selected Replacement Image

  function removeSelectedImage() {

    if (actionLock.current) return

    setSelectedImage(null)

    setFormError('')

  }


  // Validate Gallery Form

  function validateForm() {

    if (
      formData.title.trim().length < 2 ||
      formData.title.trim().length > 100
    ) {

      return 'Title must contain 2 to 100 characters'

    }

    if (formData.description.trim().length > 500) {

      return 'Description must not exceed 500 characters'

    }

    if (formData.altText.trim().length > 150) {

      return 'Alternative text must not exceed 150 characters'

    }

    const order = Number(formData.displayOrder)

    if (
      String(formData.displayOrder).trim() === '' ||
      !Number.isInteger(order) ||
      order < 0 ||
      order > 10000
    ) {

      return 'Display order must be a whole number between 0 and 10000'

    }

    if (
      !['Published', 'Hidden'].includes(
        formData.status
      )
    ) {

      return 'Invalid gallery status'

    }

    if (!editingId && !selectedImage) {

      return 'Please select a gallery image'

    }

    if (selectedImage) {

      return validateImage(selectedImage)

    }

    return ''

  }


  // Refresh After Successful Mutation

  async function refreshAfterSave() {

    try {

      await fetchGallery()

    } catch {

      showToast(
        'Changes saved. Refresh the gallery to view them.',
        'info'
      )

    }

  }


  // Save Gallery Image

  async function handleSubmit(e) {

    e.preventDefault()

    if (actionLock.current) return

    const validationError = validateForm()

    if (validationError) {

      setFormError(validationError)

      return

    }

    actionLock.current = true

    setBusy(true)

    setFormError('')

    try {

      const data = new FormData()

      data.append(
        'title',
        formData.title.trim()
      )

      data.append(
        'description',
        formData.description.trim()
      )

      data.append(
        'altText',
        formData.altText.trim()
      )

      data.append(
        'displayOrder',
        String(formData.displayOrder)
      )

      data.append(
        'status',
        formData.status
      )

      if (selectedImage) {

        data.append(
          'image',
          selectedImage
        )

      }

      const res = editingId

        ? await api.put(
            `/gallery/${editingId}`,
            data,
            { timeout: 120000 }
          )

        : await api.post(
            '/gallery',
            data,
            { timeout: 120000 }
          )

      if (!res.data.success) {

        throw new Error(
          res.data.message ||
          'Unable to save gallery image'
        )

      }

      showToast(

        editingId

          ? 'Gallery image updated successfully'

          : 'Gallery image added successfully',

        'success'

      )

      if (res.data.cleanupPending) {

        showToast(
          'Old image cleanup may require attention',
          'info'
        )

      }

      setShowModal(false)

      setEditingId(null)

      setSelectedImage(null)

      await refreshAfterSave()

    } catch (error) {

      const message =
        error.response?.data?.message ||
        error.message ||
        'Failed to save gallery image'

      setFormError(message)

      showToast(message, 'error')

    } finally {

      actionLock.current = false

      setBusy(false)

    }

  }


  // Toggle Image Visibility

  async function toggleStatus(item) {

    if (actionLock.current) return

    const id = item._id || item.id

    const nextStatus =

      item.status === 'Published'

        ? 'Hidden'

        : 'Published'

    actionLock.current = true

    setBusy(true)

    try {

      const res = await api.put(
        `/gallery/${id}`,
        {
          status: nextStatus
        }
      )

      if (!res.data.success) {

        throw new Error(
          res.data.message ||
          'Unable to update image status'
        )

      }

      showToast(

        nextStatus === 'Published'

          ? 'Image published successfully'

          : 'Image hidden successfully',

        'success'

      )

      await refreshAfterSave()

    } catch (error) {

      showToast(

        error.response?.data?.message ||
        error.message ||
        'Failed to update image status',

        'error'

      )

    } finally {

      actionLock.current = false

      setBusy(false)

    }

  }


  // Delete Gallery Image

  async function deleteImage(item) {

    if (actionLock.current) return

    if (

      !window.confirm(

        `Permanently delete "${item.title}" from the gallery?`

      )

    ) return

    actionLock.current = true

    setBusy(true)

    try {

      const res = await api.delete(
        `/gallery/${item._id || item.id}`
      )

      if (!res.data.success) {

        throw new Error(
          res.data.message ||
          'Unable to delete gallery image'
        )

      }

      showToast(
        'Gallery image deleted successfully',
        'success'
      )

      if (res.data.cleanupPending) {

        showToast(
          'Cloudinary cleanup may require attention',
          'info'
        )

      }

      await refreshAfterSave()

    } catch (error) {

      showToast(

        error.response?.data?.message ||
        error.message ||
        'Failed to delete gallery image',

        'error'

      )

    } finally {

      actionLock.current = false

      setBusy(false)

    }

  }


  // Render Statistic Card

  function renderStat(Icon, title, value, color) {

    return (

      <div className={cardStyle}>

        <div className="flex items-center justify-between gap-4">

          <div>

            <p className="text-gray-400 text-sm">
              {title}
            </p>

            <h2 className="text-3xl font-bold text-white mt-2">
              {value}
            </h2>

          </div>

          <div
            className="w-14 h-14 rounded-xl flex items-center justify-center"
            style={{
              backgroundColor: `${color}20`,
              color
            }}
          >

            <Icon size={26} />

          </div>

        </div>

      </div>

    )

  }


  const sectionBusy =
    sectionSaving ||
    settingsSaving ||
    settingsLoading

  const currentPreview =
    imagePreview || formData.image


  return (

    <div className="min-w-0 space-y-6 text-white">


      {/* Page Heading */}

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold">
            Gallery Management
          </h1>

          <p className="text-gray-400 mt-2">
            Manage gym images and public gallery content.
          </p>

        </div>

        <button
          type="button"
          onClick={openAddModal}
          disabled={busy || loading}
          className={primaryButton}
        >

          <Plus size={20} />

          Add Image

        </button>

      </div>


      {/* Statistics */}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">

        {renderStat(
          Images,
          'Total Images',
          totalImages,
          primaryColor
        )}

        {renderStat(
          Eye,
          'Published',
          publishedImages,
          '#22c55e'
        )}

        {renderStat(
          EyeOff,
          'Hidden',
          hiddenImages,
          '#eab308'
        )}

      </div>


      {/* Gallery Section Settings */}

      <div className={cardStyle}>

        <div className="flex items-center gap-3 mb-6">

          <div className="w-12 h-12 rounded-xl flex items-center justify-center bg-(--gym-primary)/15 text-(--gym-primary)">

            <Pencil size={23} />

          </div>

          <div>

            <h2 className="text-xl font-bold">
              Gallery Section Settings
            </h2>

            <p className="text-sm text-gray-400 mt-1">
              Customize your public gallery text.
            </p>

          </div>

        </div>


        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

          <form
            onSubmit={handleSaveSection}
            className="space-y-4 min-w-0"
          >

            <fieldset
              disabled={sectionBusy}
              className="space-y-4 min-w-0"
            >

              {sectionFields.map(field => (

                <div key={field.name}>

                  <label
                    htmlFor={field.name}
                    className={labelStyle}
                  >

                    {field.label}

                  </label>

                  {field.name === 'galleryDescription'

                    ? (

                      <textarea
                        id={field.name}
                        name={field.name}
                        value={sectionData[field.name]}
                        onChange={handleSectionChange}
                        maxLength={field.maxLength}
                        rows={4}
                        className={inputStyle}
                      />

                    )

                    : (

                      <input
                        id={field.name}
                        type="text"
                        name={field.name}
                        value={sectionData[field.name]}
                        onChange={handleSectionChange}
                        maxLength={field.maxLength}
                        required={
                          field.name === 'galleryHeading'
                        }
                        className={inputStyle}
                      />

                    )

                  }

                  <p className="text-xs text-gray-500 text-right mt-1">

                    {sectionData[field.name].length}
                    /{field.maxLength}

                  </p>

                </div>

              ))}

            </fieldset>


            {sectionError && (

              <div
                role="alert"
                className="flex items-center gap-2 text-red-400 text-sm"
              >

                <AlertCircle size={18} />

                {sectionError}

              </div>

            )}


            <div className="flex flex-wrap gap-3">

              <button
                type="submit"
                disabled={sectionBusy}
                className={primaryButton}
              >

                {sectionSaving

                  ? <LoaderCircle
                      size={18}
                      className="animate-spin"
                    />

                  : <Save size={18} />

                }

                Save Section Text

              </button>

              <button
                type="button"
                onClick={handleResetSection}
                disabled={sectionBusy}
                className={secondaryButton}
              >

                <RotateCcw size={18} />

                Reset Text

              </button>

            </div>

          </form>


          {/* Live Section Preview */}

          <div className="min-w-0">

            <div className="flex items-center gap-2 text-gray-400 text-sm mb-3">

              <Eye size={18} />

              Live Preview

            </div>

            <div className="bg-[#090b0e] border border-gray-800 rounded-xl min-h-72 flex flex-col justify-center items-center text-center px-5 py-10 wrap-break-word">

              <p className="text-(--gym-primary) text-sm font-semibold tracking-widest uppercase">

                {sectionData.galleryLabel}

              </p>

              <h2 className="text-3xl sm:text-4xl font-extrabold mt-4 max-w-full">

                {sectionData.galleryHeading}{' '}

                <span className="text-(--gym-primary)">

                  {sectionData.galleryHighlight}

                </span>

              </h2>

              <p className="text-gray-400 mt-4 max-w-full whitespace-pre-wrap">

                {sectionData.galleryDescription}

              </p>

            </div>

            <p className="text-xs text-gray-500 mt-3">

              Save your changes to update the public website.

            </p>

          </div>

        </div>

      </div>


      {/* Search And Filters */}

      <div className={cardStyle}>

        <div className="flex flex-col lg:flex-row gap-4">

          <div className="relative flex-1">

            <Search
              size={19}
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500"
            />

            <input
              type="search"
              aria-label="Search gallery"
              placeholder="Search gallery images..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className={`${inputStyle} pl-12`}
            />

          </div>

          <select
            aria-label="Filter image status"
            value={statusFilter}
            onChange={e => setStatusFilter(e.target.value)}
            className={`${inputStyle} lg:w-48`}
          >

            <option value="All">
              All Status
            </option>

            <option value="Published">
              Published
            </option>

            <option value="Hidden">
              Hidden
            </option>

          </select>

          <button
            type="button"
            onClick={() => fetchGallery().catch(() => {})}
            disabled={loading || busy}
            className={secondaryButton}
          >

            <RefreshCw
              size={18}
              className={loading ? 'animate-spin' : ''}
            />

            Refresh

          </button>

        </div>

      </div>


      {/* Loading State */}

      {loading && (

        <div className={`${cardStyle} flex items-center justify-center gap-3 py-12`}>

          <LoaderCircle
            size={25}
            className="animate-spin text-(--gym-primary)"
          />

          Loading gallery images...

        </div>

      )}


      {/* Error State */}

      {loadError && (

        <div
          role="alert"
          className="bg-red-500/10 border border-red-500/30 rounded-xl p-5"
        >

          <p className="text-red-400">

            {loadError}

          </p>

          <button
            type="button"
            disabled={busy || loading}
            onClick={() => fetchGallery().catch(() => {})}
            className="text-red-300 underline mt-3"
          >

            Try Again

          </button>

        </div>

      )}


      {/* Empty Gallery */}

      {!loading &&
        !loadError &&
        filteredGallery.length === 0 && (

          <div className={`${cardStyle} text-center py-16`}>

            <Images
              size={56}
              className="mx-auto text-gray-600 mb-4"
            />

            <h3 className="text-xl font-bold">

              {gallery.length

                ? 'No matching images'

                : 'Your gallery is empty'

              }

            </h3>

            <p className="text-gray-400 mt-2">

              {gallery.length

                ? 'Try changing your search or filter.'

                : 'Upload your first gym gallery image.'

              }

            </p>

            {!gallery.length && (

              <button
                type="button"
                onClick={openAddModal}
                disabled={busy}
                className={`${primaryButton} mx-auto mt-5`}
              >

                <ImagePlus size={19} />

                Upload Image

              </button>

            )}

          </div>

      )}


      {/* Gallery Image Cards */}

      {!loading && (

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">

          {filteredGallery.map(item => (

            <div
              key={item._id || item.id}
              className="bg-[#111418] border border-gray-800 rounded-xl overflow-hidden hover:border-(--gym-primary) transition"
            >

              {/* Gallery Image */}

              <div className="relative h-56 bg-[#090b0e]">

                <img
                  src={item.image}
                  alt={item.altText || item.title}
                  loading="lazy"
                  className="w-full h-full object-cover"
                />

                <div className="absolute inset-0 bg-linear-to-t from-black/70 to-transparent pointer-events-none" />

                <span className={`absolute top-3 left-3 px-3 py-1 rounded-full text-xs font-semibold ${

                  item.status === 'Published'

                    ? 'bg-green-950 text-green-400'

                    : 'bg-yellow-950 text-yellow-400'

                }`}>

                  {item.status}

                </span>

                <button
                  type="button"
                  aria-label={`Preview ${item.title}`}
                  onClick={() => setViewImage(item)}
                  className="absolute top-3 right-3 bg-black/70 rounded-lg p-2 hover:bg-(--gym-primary) transition"
                >

                  <Eye size={19} />

                </button>

                <div className="absolute bottom-3 left-4 text-xs text-white">

                  Display Order: {item.displayOrder}

                </div>

              </div>


              {/* Image Information */}

              <div className="p-5 space-y-4">

                <div>

                  <h3 className="text-lg font-bold wrap-break-word">

                    {item.title}

                  </h3>

                  <p className="text-gray-400 text-sm mt-2 line-clamp-3 wrap-break-word">

                    {item.description ||
                      'No description provided.'}

                  </p>

                </div>

                <div className="grid grid-cols-3 gap-2">

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => openEditModal(item)}
                    className="flex items-center justify-center gap-2 rounded-lg py-2.5 bg-blue-500/10 text-blue-400 hover:bg-blue-500/20 disabled:opacity-50"
                  >

                    <Pencil size={16} />

                    Edit

                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => toggleStatus(item)}
                    className="flex items-center justify-center gap-2 rounded-lg py-2.5 bg-yellow-500/10 text-yellow-400 hover:bg-yellow-500/20 disabled:opacity-50"
                  >

                    {item.status === 'Published'

                      ? <EyeOff size={16} />

                      : <Eye size={16} />

                    }

                    {item.status === 'Published'

                      ? 'Hide'

                      : 'Show'

                    }

                  </button>

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => deleteImage(item)}
                    className="flex items-center justify-center gap-2 rounded-lg py-2.5 bg-red-500/10 text-red-400 hover:bg-red-500/20 disabled:opacity-50"
                  >

                    <Trash2 size={16} />

                    Delete

                  </button>

                </div>

              </div>

            </div>

          ))}

        </div>

      )}


      {/* Add And Edit Image Modal */}

      {showModal && (

        <div
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={closeModal}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="gallery-modal-title"
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[#111418] border border-gray-800 rounded-2xl p-5 sm:p-6"
            onClick={e => e.stopPropagation()}
          >

            <div className="flex items-center justify-between gap-4 mb-6">

              <h2
                id="gallery-modal-title"
                className="text-2xl font-bold"
              >

                {editingId

                  ? 'Edit Gallery Image'

                  : 'Add Gallery Image'

                }

              </h2>

              <button
                type="button"
                aria-label="Close dialog"
                disabled={busy}
                onClick={closeModal}
                className="p-2 text-gray-400 hover:text-white disabled:opacity-50"
              >

                <X size={24} />

              </button>

            </div>


            <form
              onSubmit={handleSubmit}
              className="space-y-5"
            >

              <fieldset
                disabled={busy}
                className="space-y-5 min-w-0"
              >


                {/* Image Preview */}

                {currentPreview && (

                  <div className="relative rounded-xl overflow-hidden bg-black border border-gray-800">

                    <img
                      src={currentPreview}
                      alt="Gallery image preview"
                      className="w-full h-56 object-contain"
                    />

                    {selectedImage && (

                      <button
                        type="button"
                        aria-label="Remove selected replacement"
                        onClick={removeSelectedImage}
                        className="absolute top-3 right-3 p-2 rounded-lg bg-red-600 text-white"
                      >

                        <X size={18} />

                      </button>

                    )}

                  </div>

                )}


                {/* Drag And Drop Upload */}

                <div
                  onDragOver={e => {

                    e.preventDefault()

                    if (!busy) setDragging(true)

                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={handleDrop}
                  className={`border-2 border-dashed rounded-xl p-6 text-center transition ${

                    dragging

                      ? 'border-(--gym-primary) bg-white/5'

                      : 'border-gray-700 bg-[#090b0e]'

                  }`}
                >

                  <UploadCloud
                    size={36}
                    className="mx-auto text-(--gym-primary) mb-3"
                  />

                  <p className="font-semibold wrap-break-word">

                    {selectedImage

                      ? selectedImage.name

                      : 'Drag and drop your image here'

                    }

                  </p>

                  <p className="text-gray-500 text-xs mt-2">

                    JPG, PNG, WEBP — Maximum 5 MB

                  </p>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="hidden"
                  />

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className={`${primaryButton} mx-auto mt-4`}
                  >

                    <ImagePlus size={18} />

                    {currentPreview

                      ? 'Replace Image'

                      : 'Browse Image'

                    }

                  </button>

                  {selectedImage && (

                    <p className="flex items-center justify-center gap-2 text-green-400 text-xs mt-3">

                      <CheckCircle size={15} />

                      Image ready to upload

                    </p>

                  )}

                </div>


                {/* Image Title */}

                <div>

                  <label
                    htmlFor="gallery-title"
                    className={labelStyle}
                  >

                    Image Title *

                  </label>

                  <input
                    id="gallery-title"
                    type="text"
                    name="title"
                    value={formData.title}
                    onChange={handleChange}
                    placeholder="e.g. Modern Equipment"
                    minLength={2}
                    maxLength={100}
                    required
                    className={inputStyle}
                  />

                </div>


                {/* Image Description */}

                <div>

                  <label
                    htmlFor="gallery-description"
                    className={labelStyle}
                  >

                    Description

                  </label>

                  <textarea
                    id="gallery-description"
                    name="description"
                    value={formData.description}
                    onChange={handleChange}
                    placeholder="Describe your gym facility..."
                    rows={3}
                    maxLength={500}
                    className={inputStyle}
                  />

                </div>


                {/* Alternative Text */}

                <div>

                  <label
                    htmlFor="gallery-alt"
                    className={labelStyle}
                  >

                    Alternative Text

                  </label>

                  <input
                    id="gallery-alt"
                    type="text"
                    name="altText"
                    value={formData.altText}
                    onChange={handleChange}
                    placeholder="Describe what appears in the image"
                    maxLength={150}
                    className={inputStyle}
                  />

                  <p className="text-xs text-gray-500 mt-2">

                    Helps screen reader users understand the image.

                  </p>

                </div>


                {/* Display Order And Status */}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">

                  <div>

                    <label
                      htmlFor="gallery-order"
                      className={labelStyle}
                    >

                      Display Order

                    </label>

                    <input
                      id="gallery-order"
                      type="number"
                      name="displayOrder"
                      value={formData.displayOrder}
                      onChange={handleChange}
                      min={0}
                      max={10000}
                      step={1}
                      required
                      className={inputStyle}
                    />

                    <p className="text-xs text-gray-500 mt-2">

                      Lower numbers appear first.

                    </p>

                  </div>

                  <div>

                    <label
                      htmlFor="gallery-status"
                      className={labelStyle}
                    >

                      Status

                    </label>

                    <select
                      id="gallery-status"
                      name="status"
                      value={formData.status}
                      onChange={handleChange}
                      className={inputStyle}
                    >

                      <option value="Published">
                        Published
                      </option>

                      <option value="Hidden">
                        Hidden
                      </option>

                    </select>

                  </div>

                </div>

              </fieldset>


              {/* Form Error */}

              {formError && (

                <div
                  role="alert"
                  className="flex items-center gap-2 bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-red-400 text-sm"
                >

                  <AlertCircle
                    size={19}
                    className="shrink-0"
                  />

                  {formError}

                </div>

              )}


              {/* Modal Actions */}

              <div className="flex flex-col sm:flex-row gap-3">

                <button
                  type="submit"
                  disabled={busy}
                  className={`${primaryButton} flex-1`}
                >

                  {busy

                    ? <LoaderCircle
                        size={19}
                        className="animate-spin"
                      />

                    : <Save size={19} />

                  }

                  {busy

                    ? 'Saving Image...'

                    : editingId

                      ? 'Update Image'

                      : 'Save Image'

                  }

                </button>

                <button
                  type="button"
                  onClick={closeModal}
                  disabled={busy}
                  className={secondaryButton}
                >

                  Cancel

                </button>

              </div>

            </form>

          </div>

        </div>

      )}


      {/* Fullscreen Image Viewer */}

      {viewImage && (

        <div
          className="fixed inset-0 z-60 bg-black/95 flex items-center justify-center p-4"
          onClick={() => setViewImage(null)}
        >

          <div
            role="dialog"
            aria-modal="true"
            aria-label="Gallery image viewer"
            className="relative w-full max-w-5xl"
            onClick={e => e.stopPropagation()}
          >

            <button
              type="button"
              aria-label="Close image viewer"
              onClick={() => setViewImage(null)}
              className="absolute top-3 right-3 p-3 rounded-full bg-black/70 text-white hover:bg-(--gym-primary)"
            >

              <X size={24} />

            </button>

            <img
              src={viewImage.image}
              alt={viewImage.altText || viewImage.title}
              className="w-full max-h-[75vh] object-contain rounded-xl"
            />

            <div className="text-center mt-5 max-h-[15vh] overflow-y-auto">

              <h2 className="text-2xl font-bold">

                {viewImage.title}

              </h2>

              <p className="text-gray-400 mt-2 wrap-break-word">

                {viewImage.description}

              </p>

            </div>

          </div>

        </div>

      )}

    </div>

  )

}


export default GalleryManagement
