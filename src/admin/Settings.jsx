import React, { useState, useEffect, useRef } from 'react'

import {
  Dumbbell,
  Building2,
  Palette,
  ImagePlus,
  Image,
  RefreshCw,
  RotateCcw,
  Save,
  Clock,
  Phone,
  Eye,
  CheckCircle,
  AlertCircle,
  Trash2,
  UploadCloud,
  LoaderCircle
} from 'lucide-react'

import {
  useGym,
  defaultSettings
} from '../context/GymContext'

import { useToast } from '../context/ToastContext'
import PaymentAccountEditor from './PaymentAccountEditor'

function useImagePreview(file) {
  const [preview, setPreview] = useState('')
  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])
  return file ? preview : ''
}

function ImageUpload({ id, file, onSelect, disabled }) {
  const [dragging, setDragging] = useState(false)
  const inputRef = useRef(null)

  return (
    <div
      onDragOver={e => {
        e.preventDefault()
        if (!disabled) setDragging(true)
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={e => {
        e.preventDefault()
        setDragging(false)
        if (!disabled) onSelect(Array.from(e.dataTransfer.files))
      }}
      className={`rounded-xl border-2 border-dashed p-5 text-center transition ${dragging ? 'border-(--gym-primary) bg-white/5' : 'border-gray-700 bg-[#090b0e]'}`}
    >
      <UploadCloud size={30} className="mx-auto mb-2 text-gray-400" />
      <p className="text-sm text-gray-300 wrap-break-word">
        {file ? file.name : 'Drag and drop an image here'}
      </p>
      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        disabled={disabled}
        className="hidden"
        onChange={e => {
          const files = Array.from(e.target.files || [])
          e.target.value = ''
          if (files.length) onSelect(files)
        }}
      />
      <button type="button" disabled={disabled}
        onClick={() => inputRef.current?.click()}
        className="mt-3 rounded-lg px-4 py-2 font-semibold text-white bg-(--gym-primary) disabled:opacity-50">
        {file ? 'Replace Image' : 'Browse Image'}
      </button>
      <p className="mt-2 text-xs text-gray-400">JPG, PNG, WEBP · Max 5 MB</p>
      {file && <p className="mt-2 text-xs text-green-400">Selected — save settings to upload</p>}
    </div>
  )
}

const heroFields = [
  { key: 'heroHeading', label: 'Main Heading', limit: 80, required: true },
  { key: 'heroHighlight', label: 'Highlighted Heading', limit: 80 },
  { key: 'heroDescription', label: 'Description', limit: 300 },
  { key: 'heroPrimaryButton', label: 'Primary Button Text', limit: 30, required: true },
  { key: 'heroSecondaryButton', label: 'Secondary Button Text', limit: 30, required: true }
]

const generalKeys = ['gymName', 'tagline', 'logo', 'heroImage', 'primaryColor', 'email', 'phone', 'address', 'openingTime', 'closingTime', 'workingDays']

function pickHero(settings) {
  return Object.fromEntries(heroFields.map(({ key }) => [key, settings[key] ?? defaultSettings[key]]))
}

function HeroPreview({ text, branding, image }) {
  return (
    <div className="relative min-h-72 rounded-xl overflow-hidden border border-gray-700 bg-[#090b0e]">
      <img key={image} src={image || '/gym.jpg'} alt="" className="absolute inset-0 w-full h-full object-cover" onError={e => { if (e.currentTarget.getAttribute('src') !== '/gym.jpg') { e.currentTarget.src = '/gym.jpg' } else { e.currentTarget.style.visibility = 'hidden' } }} />
      <div className="absolute inset-0 bg-linear-to-r from-black/95 via-black/75 to-black/30" />
      <div className="relative p-5 md:p-8 text-white wrap-break-word">
        <p className="text-xs mb-3" style={{ color: branding.primaryColor }}>{branding.address}</p>
        <h2 className="text-2xl sm:text-3xl font-black leading-tight">{text.heroHeading}
          {text.heroHighlight && <span className="block" style={{ color: branding.primaryColor }}>{text.heroHighlight}</span>}
        </h2>
        <h3 className="text-xl font-bold mt-3">{branding.gymName.toUpperCase()}</h3>
        <p className="mt-2" style={{ color: branding.primaryColor }}>{branding.tagline}</p>
        {text.heroDescription && <p className="mt-3 text-sm text-gray-200">{text.heroDescription}</p>}
        <div className="flex flex-wrap gap-3 mt-5">
          <span className="max-w-full rounded-lg px-4 py-2 font-semibold" style={{ backgroundColor: branding.primaryColor }}>{text.heroPrimaryButton}</span>
          <span className="max-w-full rounded-lg px-4 py-2 border border-white/70">{text.heroSecondaryButton}</span>
        </div>
      </div>
    </div>
  )
}

function HeroEditor({ disabled }) {
  const { settings, saveHeroSettings, resetHeroSettings, saving, loading } = useGym()
  const { showToast } = useToast()
  const [data, setData] = useState(() => pickHero(settings))
  const [error, setError] = useState('')
  const [working, setWorking] = useState(false)
  const dirty = useRef(false)
  const lock = useRef(false)
  const busy = disabled || working || saving || loading

  useEffect(() => {
    if (!dirty.current) setData(pickHero(settings))
  }, [settings])

  async function submit(reset = false) {
    if (busy || lock.current) return
    if (reset && !window.confirm('Restore only Hero text to defaults?')) return
    if (!reset) {
      for (const field of heroFields) {
        if ((field.required && !data[field.key].trim()) || data[field.key].length > field.limit) {
          setError(`${field.label} is invalid`)
          return
        }
      }
    }
    lock.current = true
    setWorking(true)
    setError('')
    try {
      const result = await (reset ? resetHeroSettings() : saveHeroSettings(data))
      if (!result) throw new Error('Hero settings operation did not complete')
      dirty.current = false
      setData(pickHero(result))
      showToast(reset ? 'Hero text restored successfully.' : 'Hero settings saved successfully.', 'success')
    } catch (err) {
      const message = err.response?.data?.message || err.message || 'Unable to save Hero settings'
      setError(message)
      showToast(message, 'error')
    } finally {
      lock.current = false
      setWorking(false)
    }
  }

  return (
    <form onSubmit={e => { e.preventDefault(); submit() }} className="bg-[#111418] border border-gray-800 rounded-xl p-5 md:p-6 space-y-5">
      <h2 className="text-xl font-bold">Hero Section Management</h2>
      <p className="text-sm text-gray-400">Customize homepage text independently of branding settings.</p>
      <fieldset disabled={busy} className="space-y-4 min-w-0">
        {heroFields.map(field => {
          const props = {
            id: field.key,
            value: data[field.key],
            maxLength: field.limit,
            required: field.required,
            className: 'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary)',
            onChange: e => {
              dirty.current = true
              setData(old => ({ ...old, [field.key]: e.target.value }))
              setError('')
            }
          }
          return (
            <div key={field.key}>
              <div className="flex justify-between gap-2 mb-2">
                <label htmlFor={field.key} className="text-sm text-gray-300">{field.label}</label>
                <span className="text-xs text-gray-400">{data[field.key].length}/{field.limit}</span>
              </div>
              {field.key === 'heroDescription' ? <textarea {...props} rows={3} /> : <input {...props} type="text" />}
            </div>
          )
        })}
        <h3 className="font-bold">Live Preview</h3>
        <HeroPreview text={data} branding={settings} image={settings.heroImage} />
        {error && <p role="alert" className="text-red-400 text-sm">{error}</p>}
        <div className="flex flex-wrap gap-3">
          <button type="submit" className="flex items-center gap-2 rounded-lg px-5 py-3 bg-(--gym-primary) text-white font-semibold disabled:opacity-50">
            {working ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />} Save Hero Settings
          </button>
          <button type="button" onClick={() => submit(true)} className="flex items-center gap-2 rounded-lg border border-gray-700 px-5 py-3 disabled:opacity-50"><RotateCcw size={18} /> Reset Hero Text</button>
        </div>
      </fieldset>
    </form>
  )
}

function Settings() {

  const {
    settings,
    saveSettings,
    resetSettings,
    refreshSettings,
    loading,
    saving,
    error: loadError
  } = useGym()

  const { showToast } = useToast()

  const [formData, setFormData] = useState({
    ...settings
  })

  const [error, setError] = useState('')

  const [editorVersion, setEditorVersion] = useState(0)
  const [uploading, setUploading] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [heroFile, setHeroFile] = useState(null)
  const logoPreview = useImagePreview(logoFile) || formData.logo
  const heroPreview = useImagePreview(heroFile) || formData.heroImage || '/gym.jpg'
  const busy = uploading || saving || loading
  const lock = useRef(false)
  const dirty = useRef(false)

  useEffect(() => {
    if (!dirty.current) setFormData({ ...settings })
  }, [settings])

  const primaryColor = formData.primaryColor

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5 md:p-6'

  const inputStyle =
    'w-full bg-[#090b0e] border border-gray-700 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary) transition'

  const labelStyle =
    'block text-gray-300 text-sm font-medium mb-2'

  const colors = [
    { name: 'Orange', value: '#f97316' },
    { name: 'Red', value: '#ef4444' },
    { name: 'Blue', value: '#3b82f6' },
    { name: 'Green', value: '#22c55e' },
    { name: 'Purple', value: '#a855f7' },
    { name: 'Yellow', value: '#eab308' },
    { name: 'Pink', value: '#ec4899' },
    { name: 'Cyan', value: '#06b6d4' }
  ]

  // Handle Input Changes

  function handleChange(e) {

    dirty.current = true
    const { name, value } = e.target

    setFormData(previous => ({
      ...previous,
      [name]: value
    }))

    setError('')

  }

  // Handle Theme Color

  function handleColorChange(color) {
    dirty.current = true

    setFormData(previous => ({
      ...previous,
      primaryColor: color
    }))

  }

  // Display Error

  function showError(message) {

    setError(message)

    showToast(message, 'error')

  }

  function selectImage(files, type) {
    if (busy || lock.current) return
    if (files.length !== 1) return showError('Select exactly one image')
    const file = files[0]
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      return showError('Only JPG, PNG and WEBP images are allowed')
    }
    if (!file.size || file.size > 5 * 1024 * 1024) {
      return showError('Image must be non-empty and no larger than 5 MB')
    }
    dirty.current = true
    setError('')
    if (type === 'logo') setLogoFile(file)
    else setHeroFile(file)
  }

  // Remove Logo

  function removeLogo() {
    setLogoFile(null)
    dirty.current = true

    setFormData(previous => ({
      ...previous,
      logo: ''
    }))

  }

  // Restore Default Hero Image

  function resetHeroImage() {
    setHeroFile(null)
    dirty.current = true

    setFormData(previous => ({
      ...previous,
      heroImage: defaultSettings.heroImage
    }))

    showToast(
      'Default hero image selected. Save settings to apply.',
      'info'
    )

  }

  async function runAction(action, message) {
    if (lock.current || busy) return
    lock.current = true
    setUploading(true)
    setError('')
    try {
      const saved = await action()
      if (!saved) throw new Error('Settings operation did not complete')
      dirty.current = false
      setLogoFile(null)
      setHeroFile(null)
      setFormData({ ...saved })
      showToast(message, 'success')
    } catch (err) {
      showError(err.response?.data?.message || err.message || 'Unable to update settings')
    } finally {
      lock.current = false
      setUploading(false)
    }
  }

  function handleSubmit(e) {
    e.preventDefault()
    if (formData.gymName.trim().length < 2) {
      showError('Gym name must contain at least 2 characters.')
      return
    }
    runAction(() => saveSettings(Object.fromEntries(generalKeys.map(key => [key, formData[key]])), { logoFile, heroFile }), 'Gym settings saved successfully.')
  }

  function handleReset() {
    if (window.confirm('Restore all default gym settings for everyone?')) {
      runAction(async () => {
        const result = await resetSettings()
        setEditorVersion(v => v + 1)
        return result
      }, 'Default settings restored successfully.')
    }
  }

  function handleRefresh() {
    if (dirty.current && !window.confirm('Discard unsaved changes?')) return
    runAction(refreshSettings, 'Gym settings refreshed.')
  }

  // Section Heading

  function renderHeading(Icon, title, description) {

    return (
      <div className="flex items-center gap-3 mb-6">

        <div
          className="w-12 h-12 rounded-lg flex items-center justify-center shrink-0"
          style={{
            backgroundColor: `${primaryColor}20`,
            color: primaryColor
          }}
        >

          <Icon size={25} />

        </div>

        <div>

          <h2 className="text-xl font-bold">

            {title}

          </h2>

          <p className="text-gray-400 text-sm mt-1">

            {description}

          </p>

        </div>

      </div>
    )

  }

  return (
    <div className="space-y-6">

      {/* Page Heading */}

      <div>

        <h1 className="text-3xl font-bold">

          Gym Settings

        </h1>

        <p className="text-gray-400 mt-2">

          Manage your gym branding, website appearance
          and business information.

        </p>

      </div>

      <button type="button" onClick={handleRefresh} disabled={busy} className="flex gap-2 items-center border border-gray-700 rounded-lg px-4 py-3 disabled:opacity-50">
        <RefreshCw size={18} /> Refresh Settings
      </button>
      {loadError && <p role="alert" className="text-red-400">{loadError}</p>}
      {loading && <p className="text-gray-400">Loading settings...</p>}
      <form
        onSubmit={handleSubmit}
        className="space-y-6"
      >

        <fieldset disabled={busy} className="space-y-6 min-w-0">
        {/* ============================ */}
        {/* GENERAL INFORMATION */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            Building2,
            'General Information',
            'Manage your gym name and branding.'
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div>

              <label
                htmlFor="gymName"
                className={labelStyle}
              >

                Gym Name

              </label>

              <input
                id="gymName"
                type="text"
                name="gymName"
                value={formData.gymName}
                onChange={handleChange}
                placeholder="Enter gym name"
                className={inputStyle}
                minLength={2}
                maxLength={100}
                required
              />

            </div>

            <div>

              <label
                htmlFor="tagline"
                className={labelStyle}
              >

                Gym Tagline

              </label>

              <input
                id="tagline"
                type="text"
                name="tagline"
                value={formData.tagline}
                onChange={handleChange}
                placeholder="Enter gym tagline"
                className={inputStyle}
                maxLength={200}
              />

            </div>

          </div>

        </div>

        {/* ============================ */}
        {/* GYM LOGO */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            ImagePlus,
            'Gym Logo',
            'Upload your gym brand logo from your computer.'
          )}

          <div className="flex flex-col md:flex-row items-center gap-6">

            <div className="w-36 h-36 bg-[#090b0e] border border-gray-700 rounded-2xl flex items-center justify-center overflow-hidden shrink-0">

              {logoPreview ? (

                <img
                  src={logoPreview}
                  alt="Gym logo preview"
                  className="w-full h-full object-contain p-3"
                />

              ) : (

                <Dumbbell
                  size={65}
                  style={{ color: primaryColor }}
                />

              )}

            </div>

            <div className="flex-1 w-full">

              <ImageUpload id="logoUpload" file={logoFile}
                disabled={busy} onSelect={files => selectImage(files, 'logo')} />
              <p className="mt-2 text-xs text-gray-400">Recommended: 512 × 512 pixels</p>
              {(logoPreview || logoFile) && (

                <button
                  type="button"
                  onClick={removeLogo}
                  disabled={busy}
                  className="flex items-center gap-2 text-red-400 text-sm mt-4 cursor-pointer hover:text-red-300"
                >

                  <Trash2 size={17} />

                  Remove Logo

                </button>

              )}

            </div>

          </div>

        </div>

        {/* ============================ */}
        {/* HERO BACKGROUND IMAGE */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            Image,
            'Hero Background Image',
            'Customize your public homepage background.'
          )}

          {/* Hero Preview */}

          <HeroPreview text={pickHero(settings)} branding={formData} image={heroPreview} />

          <div className="mt-5">
            <ImageUpload id="heroUpload" file={heroFile}
              disabled={busy} onSelect={files => selectImage(files, 'hero')} />
          </div>
          <div className="flex flex-wrap gap-3 mt-5">
            <button
              type="button"
              onClick={resetHeroImage}
              disabled={busy}
              className="flex items-center justify-center gap-2 px-5 py-3 border border-gray-700 rounded-lg text-gray-300 hover:bg-white/5 cursor-pointer transition"
            >

              <RotateCcw size={19} />

              Restore Default

            </button>

          </div>

          {/* Image Recommendation */}

          <div className="bg-[#090b0e] border border-gray-800 rounded-lg p-4 mt-5">

            <p className="text-sm font-semibold">

              Recommended Image Size

            </p>

            <p className="text-gray-400 text-sm mt-2">

              Use a landscape image with a resolution
              of 1920 × 1080 pixels.

            </p>

            <p className="text-gray-400 text-sm mt-2">

              Click Save Settings to apply your new
              hero background to the public homepage.

            </p>

          </div>

        </div>

        {/* ============================ */}
        {/* THEME COLOR */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            Palette,
            'Theme Color',
            'Customize your website primary color.'
          )}

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-4">

            {colors.map(color => (

              <button
                key={color.value}
                type="button"
                aria-pressed={primaryColor === color.value}
                onClick={() =>
                  handleColorChange(color.value)
                }
                className="flex flex-col items-center gap-3 p-3 rounded-xl border cursor-pointer transition hover:bg-white/5"
                style={{
                  borderColor:
                    primaryColor === color.value
                      ? color.value
                      : '#374151'
                }}
              >

                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center"
                  style={{
                    backgroundColor: color.value
                  }}
                >

                  {primaryColor === color.value && (

                    <CheckCircle
                      size={23}
                      className="text-white"
                    />

                  )}

                </div>

                <span className="text-sm">

                  {color.name}

                </span>

              </button>

            ))}

          </div>

          {/* Custom Color */}

          <div className="mt-6">

            <label
              htmlFor="primaryColor"
              className={labelStyle}
            >

              Custom Color

            </label>

            <div className="flex items-center gap-4">

              <input
                id="primaryColor"
                type="color"
                name="primaryColor"
                value={primaryColor}
                onChange={handleChange}
                className="w-16 h-12 bg-transparent cursor-pointer"
              />

              <div className="bg-[#090b0e] border border-gray-700 rounded-lg px-5 py-3 font-mono">

                {primaryColor.toUpperCase()}

              </div>

            </div>

          </div>

        </div>

        {/* ============================ */}
        {/* CONTACT INFORMATION */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            Phone,
            'Contact Information',
            'Manage your gym contact details.'
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">

            <div>

              <label
                htmlFor="email"
                className={labelStyle}
              >

                Email Address

              </label>

              <input
                id="email"
                type="email"
                name="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="Enter gym email"
                className={inputStyle}
              />

            </div>

            <div>

              <label
                htmlFor="phone"
                className={labelStyle}
              >

                Phone Number

              </label>

              <input
                id="phone"
                type="tel"
                name="phone"
                value={formData.phone}
                onChange={handleChange}
                placeholder="+92 300 1234567"
                className={inputStyle}
              />

            </div>

            <div className="md:col-span-2">

              <label
                htmlFor="address"
                className={labelStyle}
              >

                Gym Address

              </label>

              <textarea
                id="address"
                name="address"
                value={formData.address}
                onChange={handleChange}
                placeholder="Enter gym address"
                rows={3}
                className={`${inputStyle} resize-y`}
              />

            </div>

          </div>

        </div>

        {/* ============================ */}
        {/* WORKING HOURS */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            Clock,
            'Working Hours',
            'Manage gym opening and closing hours.'
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">

            <div>

              <label
                htmlFor="openingTime"
                className={labelStyle}
              >

                Opening Time

              </label>

              <input
                id="openingTime"
                type="time"
                name="openingTime"
                value={formData.openingTime}
                onChange={handleChange}
                className={`${inputStyle} scheme-dark`}
                required
              />

            </div>

            <div>

              <label
                htmlFor="closingTime"
                className={labelStyle}
              >

                Closing Time

              </label>

              <input
                id="closingTime"
                type="time"
                name="closingTime"
                value={formData.closingTime}
                onChange={handleChange}
                className={`${inputStyle} scheme-dark`}
                required
              />

            </div>

            <div>

              <label
                htmlFor="workingDays"
                className={labelStyle}
              >

                Working Days

              </label>

              <select
                id="workingDays"
                name="workingDays"
                value={formData.workingDays}
                onChange={handleChange}
                className={inputStyle}
              >

                <option value="Monday - Saturday">

                  Monday - Saturday

                </option>

                <option value="Monday - Friday">

                  Monday - Friday

                </option>

                <option value="Monday - Sunday">

                  Monday - Sunday

                </option>

                <option value="24/7">

                  24/7 Open

                </option>

                {![
                  'Monday - Saturday',
                  'Monday - Friday',
                  'Monday - Sunday',
                  '24/7'
                ].includes(formData.workingDays) && (

                  <option value={formData.workingDays}>

                    {formData.workingDays}

                  </option>

                )}

              </select>

            </div>

          </div>

        </div>

        {/* ============================ */}
        {/* BRANDING PREVIEW */}
        {/* ============================ */}

        <div className={cardStyle}>

          {renderHeading(
            Eye,
            'Branding Preview',
            'Preview your gym branding before saving.'
          )}

          <div className="bg-[#090b0e] border border-gray-800 rounded-xl p-6">

            <div className="flex flex-wrap items-center gap-4">

              {logoPreview ? (

                <img
                  src={logoPreview}
                  alt="Gym logo"
                  className="w-16 h-16 object-contain"
                />

              ) : (

                <Dumbbell
                  size={45}
                  style={{ color: primaryColor }}
                />

              )}

              <div className="min-w-0">

                <h2 className="text-2xl font-bold wrap-break-word">

                  {formData.gymName}

                </h2>

                <p className="text-gray-400 mt-1 wrap-break-word">

                  {formData.tagline}

                </p>

              </div>

            </div>

            <div className="flex flex-wrap gap-3 mt-6">

              <span
                className="px-6 py-3 rounded-lg font-semibold text-white"
                style={{
                  backgroundColor: primaryColor
                }}
              >

                Primary Button

              </span>

              <span
                className="px-6 py-3 rounded-lg border font-semibold"
                style={{
                  borderColor: primaryColor,
                  color: primaryColor
                }}
              >

                Secondary Button

              </span>

            </div>

          </div>

        </div>

        {/* Error Message */}

        {error && (

          <div
            role="alert"
            className="flex items-center gap-3 bg-red-500/10 border border-red-500/20 rounded-xl p-4"
          >

            <AlertCircle
              size={22}
              className="text-red-400 shrink-0"
            />

            <p className="text-red-400 text-sm">

              {error}

            </p>

          </div>

        )}

        {/* ============================ */}
        {/* SAVE AND RESET SETTINGS */}
        {/* ============================ */}

        <div className={`${cardStyle} flex flex-col sm:flex-row items-center justify-between gap-4`}>

          <div>

            <h3 className="font-bold">

              Save Your Changes

            </h3>

            <p className="text-gray-400 text-sm mt-1">

              Apply your settings to the entire website.

            </p>

          </div>

          <div className="flex flex-wrap gap-3">

            <button
              type="button"
              onClick={handleReset}
              disabled={busy}
              className="flex items-center justify-center gap-2 px-5 py-3 border border-red-500/30 text-red-400 rounded-lg hover:bg-red-500/10 cursor-pointer transition disabled:opacity-50"
            >

              <RotateCcw size={18} />

              Reset All

            </button>

            <button
              type="submit"
              disabled={busy}
              className="flex items-center justify-center gap-2 px-6 py-3 rounded-lg text-white font-semibold cursor-pointer hover:opacity-90 transition disabled:opacity-50"
              style={{
                backgroundColor: primaryColor
              }}
            >

              {uploading || saving ? <LoaderCircle size={19} className="animate-spin" /> : <Save size={19} />}

              {uploading || saving ? 'Saving Settings...' : 'Save Settings'}

            </button>

          </div>

        </div>

        </fieldset>
      </form>

      <HeroEditor key={editorVersion} disabled={busy} />

      <PaymentAccountEditor />

    </div>
  )
}

export default Settings
