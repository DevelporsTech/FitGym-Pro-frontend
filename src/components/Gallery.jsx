
import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react'

import {
  X,
  ZoomIn,
  Images,
  ImageOff,
  RefreshCw,
  AlertCircle
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import api from '../api/axios'

// ==============================
// GALLERY IMAGE COMPONENT
// ==============================

function GalleryImage({
  src,
  alt,
  className,
  loading = 'lazy'
}) {

  const [failed, setFailed] = useState(false)

  if (failed || !src) {

    return (

      <div className="w-full h-full min-h-48 bg-[#111418] flex flex-col items-center justify-center gap-3 text-gray-500">

        <ImageOff size={38} />

        <p className="text-sm">

          Image unavailable

        </p>

      </div>

    )

  }

  return (

    <img
      src={src}
      alt={alt}
      loading={loading}
      decoding="async"
      onError={() => setFailed(true)}
      className={className}
    />

  )

}

// ==============================
// GALLERY LOADING SKELETON
// ==============================

function GallerySkeleton() {

  return (

    <div
      role="status"
      aria-label="Loading gallery images"
      className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
    >

      {Array.from({ length: 6 }).map((_, index) => (

        <div
          key={index}
          className="relative h-64 bg-[#111418] border border-gray-800 rounded-xl overflow-hidden animate-pulse"
        >

          <div className="absolute inset-0 bg-gray-800/30" />

          <div className="absolute bottom-5 left-5 right-5">

            <div className="h-5 w-40 rounded bg-gray-700" />

            <div className="h-3 w-24 rounded bg-gray-800 mt-3" />

          </div>

        </div>

      ))}

    </div>

  )

}

// ==============================
// PUBLIC GALLERY
// ==============================

function Gallery() {

  const { settings } = useGym()

  const primaryColor =
    settings.primaryColor || '#f97316'

  const [images, setImages] = useState([])

  const [selectedId, setSelectedId] =
    useState(null)

  const [loading, setLoading] =
    useState(true)

  const [refreshing, setRefreshing] =
    useState(false)

  const [error, setError] =
    useState('')

  const [syncError, setSyncError] =
    useState('')

  const mountedRef = useRef(false)

  const requestRef = useRef(null)

  const loadedRef = useRef(false)

  const closeButtonRef = useRef(null)

  const triggerRef = useRef(null)

  // Selected Gallery Image

  const selectedImage = images.find(
    item => item.id === selectedId
  ) || null

  // ==============================
  // FETCH PUBLIC GALLERY
  // ==============================

  const fetchGallery = useCallback(async () => {

    if (!mountedRef.current || requestRef.current) {

      return

    }

    const controller = new AbortController()

    requestRef.current = controller

    const initialLoad = !loadedRef.current

    if (initialLoad) {

      setLoading(true)

      setError('')

    } else {

      setRefreshing(true)

    }

    try {

      const response = await api.get('/gallery', {

        signal: controller.signal,

        timeout: 15000

      })

      const data = response.data

      if (
        !data?.success ||
        !Array.isArray(data.gallery)
      ) {

        throw new Error(
          'Invalid gallery response'
        )

      }

      const galleryImages = data.gallery

        .filter(item =>
          item &&
          (item._id || item.id) &&
          typeof item.image === 'string' &&
          item.image.trim() &&
          (!item.status || item.status === 'Published')
        )

        .map(item => ({

          id: item._id || item.id,

          title: item.title || 'Gym Facility',

          description: item.description || '',

          altText: item.altText || item.title || 'Gym facility',

          image: item.image,

          displayOrder: Number(item.displayOrder) || 0

        }))

        .sort((a, b) =>
          a.displayOrder - b.displayOrder
        )

      if (
        !mountedRef.current ||
        controller.signal.aborted
      ) {

        return

      }

      setImages(galleryImages)

      setError('')

      setSyncError('')

      loadedRef.current = true

      // Close preview if image is deleted or hidden

      setSelectedId(previous => {

        if (!previous) return null

        return galleryImages.some(
          item => item.id === previous
        )
          ? previous
          : null

      })

    } catch (err) {

      if (
        !mountedRef.current ||
        controller.signal.aborted
      ) {

        return

      }

      if (!loadedRef.current) {

        setError(
          'Unable to load the gym gallery. Please try again.'
        )

      } else {

        setSyncError(
          'Unable to refresh the gallery. Showing the last loaded images.'
        )

      }

    } finally {

      if (requestRef.current === controller) {

        requestRef.current = null

        if (mountedRef.current) {

          setLoading(false)

          setRefreshing(false)

        }

      }

    }

  }, [])

  // ==============================
  // AUTOMATIC SYNCHRONIZATION
  // ==============================

  useEffect(() => {

    mountedRef.current = true

    fetchGallery()

    function refreshWhenVisible() {

      if (document.visibilityState === 'visible') {

        fetchGallery()

      }

    }

    const interval = window.setInterval(
      refreshWhenVisible,
      30000
    )

    window.addEventListener(
      'focus',
      refreshWhenVisible
    )

    window.addEventListener(
      'online',
      refreshWhenVisible
    )

    document.addEventListener(
      'visibilitychange',
      refreshWhenVisible
    )

    return () => {

      mountedRef.current = false

      requestRef.current?.abort()

      requestRef.current = null

      window.clearInterval(interval)

      window.removeEventListener(
        'focus',
        refreshWhenVisible
      )

      window.removeEventListener(
        'online',
        refreshWhenVisible
      )

      document.removeEventListener(
        'visibilitychange',
        refreshWhenVisible
      )

    }

  }, [fetchGallery])

  // ==============================
  // IMAGE PREVIEW
  // ==============================

  function openPreview(item, event) {

    triggerRef.current = event.currentTarget

    setSelectedId(item.id)

  }

  function closePreview() {

    setSelectedId(null)

  }

  const previewOpen = Boolean(selectedImage)

  // Escape Key, Focus and Scroll Lock

  useEffect(() => {

    if (!previewOpen) return

    const previousOverflow =
      document.body.style.overflow

    document.body.style.overflow = 'hidden'

    closeButtonRef.current?.focus()

    function handleKeyDown(e) {

      if (e.key === 'Escape') {

        setSelectedId(null)

      }

      // Keep keyboard focus inside the preview

      if (e.key === 'Tab') {

        e.preventDefault()

        closeButtonRef.current?.focus()

      }

    }

    window.addEventListener(
      'keydown',
      handleKeyDown
    )

    return () => {

      document.body.style.overflow =
        previousOverflow

      window.removeEventListener(
        'keydown',
        handleKeyDown
      )

      if (triggerRef.current?.isConnected) {

        triggerRef.current.focus()

      }

    }

  }, [previewOpen])

  // ==============================
  // GALLERY INTERFACE
  // ==============================

  return (

    <section
      id="gallery"
      className="bg-[#090b0e] py-20 px-6"
    >

      {/* Dynamic Section Heading */}

      <div className="text-center mb-12 max-w-3xl mx-auto">

        {settings.galleryLabel && (

          <p
            className="font-bold tracking-widest mb-3 wrap-break-word"
            style={{ color: primaryColor }}
          >

            {settings.galleryLabel}

          </p>

        )}

        <h2 className="text-4xl md:text-5xl font-black italic text-white wrap-break-word">

          {settings.galleryHeading}

          {settings.galleryHighlight && (

            <span style={{ color: primaryColor }}>

              {' '}{settings.galleryHighlight}

            </span>

          )}

        </h2>

        {settings.galleryDescription && (

          <p className="text-gray-400 mt-4 leading-relaxed wrap-break-word">

            {settings.galleryDescription}

          </p>

        )}

      </div>

      {/* Background Refresh Warning */}

      {syncError && !loading && (

        <div className="max-w-6xl mx-auto mb-6 bg-yellow-500/5 border border-yellow-500/20 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3">

          <div className="flex items-center gap-3 text-yellow-400 text-sm">

            <AlertCircle
              size={20}
              className="shrink-0"
            />

            <p>{syncError}</p>

          </div>

          <button
            type="button"
            disabled={refreshing}
            onClick={fetchGallery}
            className="flex items-center gap-2 text-yellow-400 text-sm font-medium cursor-pointer disabled:opacity-50"
          >

            <RefreshCw
              size={16}
              className={
                refreshing ? 'animate-spin' : ''
              }
            />

            Retry

          </button>

        </div>

      )}

      {/* Loading State */}

      {loading && <GallerySkeleton />}

      {/* Error State */}

      {!loading && error && (

        <div
          role="alert"
          className="max-w-2xl mx-auto bg-[#111418] border border-gray-800 rounded-2xl p-10 text-center"
        >

          <div className="w-20 h-20 bg-red-500/10 rounded-full flex items-center justify-center mx-auto">

            <AlertCircle
              size={38}
              className="text-red-400"
            />

          </div>

          <h3 className="text-white text-xl font-bold mt-6">

            Gallery Unavailable

          </h3>

          <p className="text-gray-400 text-sm mt-3">

            {error}

          </p>

          <button
            type="button"
            onClick={fetchGallery}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl text-white font-semibold mt-6 cursor-pointer hover:opacity-90 transition"
            style={{
              backgroundColor: primaryColor
            }}
          >

            <RefreshCw size={18} />

            Try Again

          </button>

        </div>

      )}

      {/* Empty Gallery */}

      {!loading && !error && images.length === 0 && (

        <div className="max-w-2xl mx-auto bg-[#111418] border border-gray-800 rounded-2xl p-10 text-center">

          <div
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto"
            style={{
              backgroundColor: `${primaryColor}15`,
              color: primaryColor
            }}
          >

            <Images size={38} />

          </div>

          <h3 className="text-white text-2xl font-bold mt-6">

            Gallery Coming Soon

          </h3>

          <p className="text-gray-400 mt-3 leading-relaxed">

            New photos of our gym and training
            facilities will be available soon.

          </p>

        </div>

      )}

      {/* Dynamic Gallery Grid */}

      {!loading && !error && images.length > 0 && (

        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">

          {images.map(item => (

            <button
              key={item.id}
              type="button"
              aria-label={`View ${item.title}`}
              onClick={event =>
                openPreview(item, event)
              }
              className="group relative h-64 rounded-xl overflow-hidden border border-gray-800 hover:border-(--gallery-primary) focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-(--gallery-primary) cursor-pointer transition-all duration-300"
              style={{
                '--gallery-primary': primaryColor
              }}
            >

              <GalleryImage
                key={item.image}
                src={item.image}
                alt={item.altText}
                className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
              />

              {/* Gradient Overlay */}

              <div className="absolute inset-0 bg-linear-to-t from-black/90 via-black/20 to-transparent" />

              {/* Zoom Icon */}

              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity duration-300">

                <div
                  className="p-4 rounded-full text-white"
                  style={{
                    backgroundColor: primaryColor
                  }}
                >

                  <ZoomIn size={28} />

                </div>

              </div>

              {/* Image Information */}

              <div className="absolute bottom-5 left-5 right-5 text-left">

                <h3 className="text-xl font-bold text-white line-clamp-2">

                  {item.title}

                </h3>

                {item.description && (

                  <p className="text-gray-300 text-sm mt-1 line-clamp-2">

                    {item.description}

                  </p>

                )}

              </div>

            </button>

          ))}

        </div>

      )}

      {/* Fullscreen Image Preview */}

      {selectedImage && (

        <div
          role="dialog"
          aria-modal="true"
          aria-label={selectedImage.title}
          onClick={closePreview}
          className="fixed inset-0 z-60 bg-black/95 flex items-center justify-center p-4 sm:p-6"
        >

          {/* Close Button */}

          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Close image preview"
            onClick={event => {

              event.stopPropagation()

              closePreview()

            }}
            className="absolute top-4 right-4 sm:top-6 sm:right-6 text-white p-3 rounded-full cursor-pointer hover:opacity-90 transition z-10"
            style={{
              backgroundColor: primaryColor
            }}
          >

            <X size={28} />

          </button>

          {/* Preview Content */}

          <div
            onClick={event =>
              event.stopPropagation()
            }
            className="max-w-5xl w-full max-h-[85dvh] overflow-y-auto text-center"
          >

            <GalleryImage
              key={selectedImage.image}
              src={selectedImage.image}
              alt={selectedImage.altText}
              loading="eager"
              className="max-h-[65dvh] max-w-full mx-auto object-contain rounded-xl"
            />

            <h3 className="text-white text-2xl font-bold mt-5 wrap-break-word">

              {selectedImage.title}

            </h3>

            {selectedImage.description && (

              <p className="text-gray-300 max-w-2xl mx-auto mt-3 leading-relaxed wrap-break-word">

                {selectedImage.description}

              </p>

            )}

            <p className="text-gray-500 text-xs mt-5">

              Press ESC to close

            </p>

          </div>

        </div>

      )}

    </section>

  )

}

export default Gallery
