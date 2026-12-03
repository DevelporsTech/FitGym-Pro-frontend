
import React, {
  useState,
  useEffect,
  useRef
} from 'react'

import {
  Bell,
  BellOff,
  AlertTriangle,
  AlertCircle,
  Info,
  CheckCheck,
  CheckCircle,
  X
} from 'lucide-react'

import { useGym } from '../context/GymContext'
import { useAuth } from '../context/AuthContext'

// ==============================
// NOTIFICATION BELL
// ==============================

function NotificationBell({
  notifications = [],
  setActivePage
}) {

  const { settings } = useGym()
  const { user } = useAuth()

  const accountKey = user?.id
    ? `fitgym-notifications-${user.role}-${user.id}`
    : 'guest'

  return (
    <NotificationPanel
      key={accountKey}
      storageKey={user?.id ? accountKey : null}
      notifications={user ? notifications : []}
      setActivePage={setActivePage}
      settings={settings}
    />
  )

}

// ==============================
// NOTIFICATION PANEL
// ==============================

function NotificationPanel({
  notifications,
  setActivePage,
  settings,
  storageKey
}) {

  const [isOpen, setIsOpen] = useState(false)

  const [filter, setFilter] = useState('all')

  const notificationRef = useRef(null)
  const bellRef = useRef(null)

  const primaryColor = settings.primaryColor

  // Load Saved Read Notifications

  const [readIds, setReadIds] = useState(() => {

    if (!storageKey) return []

    try {

      const saved = JSON.parse(
        localStorage.getItem(storageKey) || '[]'
      )

      return Array.isArray(saved)
        ? saved.filter(id => typeof id === 'string')
        : []

    } catch {

      return []

    }

  })

  // Remove Duplicate Notifications

  const uniqueNotifications = [
    ...new Map(
      notifications
        .filter(item => item?.id)
        .map(item => [item.id, item])
    ).values()
  ]

  const readSet = new Set(readIds)

  // Unread Notification Count

  const unreadCount = uniqueNotifications.filter(
    item => !readSet.has(item.id)
  ).length

  // Filter Notifications

  const filteredNotifications =
    filter === 'unread'
      ? uniqueNotifications.filter(
          item => !readSet.has(item.id)
        )
      : uniqueNotifications

  // Save Read History

  useEffect(() => {

    if (!storageKey) return

    try {

      localStorage.setItem(
        storageKey,
        JSON.stringify(readIds)
      )

    } catch (error) {

      console.warn(
        'Unable to save notification history',
        error
      )

    }

  }, [readIds, storageKey])

  // Close Notification Panel

  useEffect(() => {

    function handleOutsideClick(e) {

      if (
        notificationRef.current &&
        !notificationRef.current.contains(e.target)
      ) {

        setIsOpen(false)

      }

    }

    function handleKeyDown(e) {

      if (e.key === 'Escape' && isOpen) {

        setIsOpen(false)

        bellRef.current?.focus()

      }

    }

    document.addEventListener(
      'mousedown',
      handleOutsideClick
    )

    document.addEventListener(
      'keydown',
      handleKeyDown
    )

    return () => {

      document.removeEventListener(
        'mousedown',
        handleOutsideClick
      )

      document.removeEventListener(
        'keydown',
        handleKeyDown
      )

    }

  }, [isOpen])

  // Mark All Notifications As Read

  function markAllAsRead() {

    setReadIds(previous => [

      ...new Set([
        ...previous,
        ...uniqueNotifications.map(item => item.id)
      ])

    ])

  }

  // Mark Individual Notification As Read

  function markAsRead(id) {

    setReadIds(previous => [

      ...new Set([
        ...previous,
        id
      ])

    ])

  }

  // Open Notification Page

  function handleNotification(item) {

    markAsRead(item.id)

    if (
      item.page &&
      typeof setActivePage === 'function'
    ) {

      setActivePage(item.page)

      window.scrollTo(0, 0)

    }

    setIsOpen(false)

  }

  // Close Panel

  function closePanel() {

    setIsOpen(false)

    bellRef.current?.focus()

  }

  // Notification Icon

  function getNotificationIcon(type) {

    if (type === 'danger') {

      return (
        <AlertCircle
          size={22}
          className="text-red-400"
        />
      )

    }

    if (type === 'warning') {

      return (
        <AlertTriangle
          size={22}
          className="text-yellow-400"
        />
      )

    }

    if (type === 'success') {

      return (
        <CheckCircle
          size={22}
          className="text-green-400"
        />
      )

    }

    return (
      <Info
        size={22}
        style={{ color: primaryColor }}
      />
    )

  }

  // Notification Background

  function getIconBackground(type) {

    if (type === 'danger') {
      return 'bg-red-500/10'
    }

    if (type === 'warning') {
      return 'bg-yellow-500/10'
    }

    if (type === 'success') {
      return 'bg-green-500/10'
    }

    return 'bg-blue-500/10'

  }

  return (

    <div
      ref={notificationRef}
      className="relative"
    >

      {/* Notification Bell */}

      <button
        ref={bellRef}
        type="button"
        aria-label={`Notifications, ${unreadCount} unread`}
        aria-expanded={isOpen}
        onClick={() =>
          setIsOpen(previous => !previous)
        }
        className="relative w-11 h-11 rounded-lg flex items-center justify-center hover:bg-white/5 cursor-pointer transition"
      >

        <Bell size={23} />

        {unreadCount > 0 && (

          <span
            className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full text-[10px] font-bold flex items-center justify-center text-white"
            style={{
              backgroundColor: primaryColor
            }}
          >

            {unreadCount > 99
              ? '99+'
              : unreadCount}

          </span>

        )}

      </button>

      {/* Notification Dropdown */}

      {isOpen && (

        <div className="fixed top-20 left-3 right-3 sm:absolute sm:top-14 sm:left-auto sm:right-0 sm:w-96 bg-[#111418] border border-gray-800 rounded-xl shadow-2xl z-50 overflow-hidden">

          {/* Header */}

          <div className="flex items-center justify-between gap-3 p-4 border-b border-gray-800">

            <div>

              <h2 className="text-lg font-bold">

                Notifications

              </h2>

              <p
                aria-live="polite"
                className="text-gray-400 text-xs mt-1"
              >

                {unreadCount} unread notifications

              </p>

            </div>

            <button
              type="button"
              aria-label="Close notifications"
              onClick={closePanel}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/5 cursor-pointer"
            >

              <X size={21} />

            </button>

          </div>

          {/* Notification Filters */}

          <div className="flex items-center justify-between gap-2 p-3 border-b border-gray-800">

            <div className="flex items-center gap-2">

              <button
                type="button"
                aria-pressed={filter === 'all'}
                onClick={() => setFilter('all')}
                className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition"
                style={{
                  color:
                    filter === 'all'
                      ? primaryColor
                      : '#9ca3af',
                  backgroundColor:
                    filter === 'all'
                      ? `${primaryColor}20`
                      : 'transparent'
                }}
              >

                All ({uniqueNotifications.length})

              </button>

              <button
                type="button"
                aria-pressed={filter === 'unread'}
                onClick={() => setFilter('unread')}
                className="px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition"
                style={{
                  color:
                    filter === 'unread'
                      ? primaryColor
                      : '#9ca3af',
                  backgroundColor:
                    filter === 'unread'
                      ? `${primaryColor}20`
                      : 'transparent'
                }}
              >

                Unread ({unreadCount})

              </button>

            </div>

            {/* Mark All As Read */}

            <button
              type="button"
              onClick={markAllAsRead}
              disabled={unreadCount === 0}
              title="Mark all notifications as read"
              className="flex items-center gap-1 text-xs cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                color: primaryColor
              }}
            >

              <CheckCheck size={17} />

              Mark all as read

            </button>

          </div>

          {/* Notification List */}

          <div className="max-h-[min(24rem,calc(100dvh-15rem))] overflow-y-auto overscroll-contain">

            {filteredNotifications.length === 0 ? (

              <div className="text-center py-12 px-4">

                <BellOff
                  size={45}
                  className="mx-auto text-gray-600"
                />

                <h3 className="font-semibold mt-4">

                  You're all caught up!

                </h3>

                <p className="text-gray-400 text-sm mt-2">

                  {filter === 'unread'
                    ? 'No unread notifications.'
                    : 'No notifications available.'}

                </p>

                {filter === 'unread' &&
                  uniqueNotifications.length > 0 && (

                    <button
                      type="button"
                      onClick={() => setFilter('all')}
                      className="text-sm font-medium mt-4 cursor-pointer"
                      style={{
                        color: primaryColor
                      }}
                    >

                      View all notifications

                    </button>

                  )}

              </div>

            ) : (

              filteredNotifications.map(item => {

                const isRead = readSet.has(item.id)

                return (

                  <button
                    type="button"
                    key={item.id}
                    onClick={() =>
                      handleNotification(item)
                    }
                    aria-label={`${isRead ? 'Read' : 'Unread'} notification: ${item.title}. ${item.message}`}
                    className={`w-full text-left flex items-start gap-3 p-4 border-b border-gray-800 hover:bg-white/5 transition cursor-pointer ${
                      isRead
                        ? 'opacity-70'
                        : 'bg-white [0.03]'
                    }`}
                  >

                    {/* Notification Icon */}

                    <div
                      className={`w-11 h-11 shrink-0 rounded-lg flex items-center justify-center ${getIconBackground(item.type)}`}
                    >

                      {getNotificationIcon(item.type)}

                    </div>

                    {/* Notification Information */}

                    <div className="flex-1 min-w-0">

                      <h3 className="font-semibold text-sm">

                        {item.title}

                      </h3>

                      <p className="text-gray-400 text-xs leading-relaxed mt-1 wrap-break-word">

                        {item.message}

                      </p>

                      {item.page && (

                        <p
                          className="text-xs font-medium capitalize mt-2"
                          style={{
                            color: primaryColor
                          }}
                        >

                          View {item.page}

                        </p>

                      )}

                    </div>

                    {/* Read Indicator */}

                    {!isRead ? (

                      <div
                        className="w-2 h-2 rounded-full shrink-0 mt-2"
                        style={{
                          backgroundColor: primaryColor
                        }}
                      />

                    ) : (

                      <CheckCheck
                        size={16}
                        className="text-gray-600 shrink-0 mt-1"
                      />

                    )}

                  </button>

                )

              })

            )}

          </div>

          {/* Footer */}

          <div className="p-3 text-center border-t border-gray-800">

            <p className="text-gray-500 text-xs">

              {settings.gymName} Notifications

            </p>

          </div>

        </div>

      )}

    </div>

  )

}

export default NotificationBell
