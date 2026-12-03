
import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useRef
} from 'react'

import {
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Info,
  X
} from 'lucide-react'

const ToastContext = createContext(null)

export function ToastProvider({ children }) {

  const [toasts, setToasts] = useState([])

  const timers = useRef(new Map())

  function removeToast(id) {

    clearTimeout(timers.current.get(id))

    timers.current.delete(id)

    setToasts(previous =>
      previous.filter(toast => toast.id !== id)
    )

  }

  function showToast(message, type = 'success') {

    const id = crypto.randomUUID()

    setToasts(previous => [
      ...previous,
      { id, message, type }
    ])

    const timer = setTimeout(() => {

      removeToast(id)

    }, 4000)

    timers.current.set(id, timer)

  }

  useEffect(() => {

    return () => {

      timers.current.forEach(timer => clearTimeout(timer))

      timers.current.clear()

    }

  }, [])

  const styles = {
    success: {
      icon: CheckCircle,
      color: '#22c55e',
      title: 'Success'
    },
    error: {
      icon: AlertCircle,
      color: '#ef4444',
      title: 'Error'
    },
    warning: {
      icon: AlertTriangle,
      color: '#eab308',
      title: 'Warning'
    },
    info: {
      icon: Info,
      color: '#3b82f6',
      title: 'Information'
    }
  }

  return (
    <ToastContext.Provider value={{ showToast }}>

      {children}

      <div className="fixed top-24 right-4 left-4 sm:left-auto sm:w-96 z-100 space-y-3 pointer-events-none">

        {toasts.map(toast => {

          const style = styles[toast.type] || styles.info

          const Icon = style.icon

          return (
            <div
              key={toast.id}
              role={toast.type === 'error' ? 'alert' : 'status'}
              className="bg-[#111418] text-white border border-gray-800 rounded-xl shadow-2xl p-4 flex items-start gap-3 pointer-events-auto"
              style={{
                borderLeft: `4px solid ${style.color}`
              }}
            >

              <Icon
                size={24}
                style={{ color: style.color }}
                className="shrink-0"
              />

              <div className="flex-1 min-w-0">

                <h3 className="font-bold">

                  {style.title}

                </h3>

                <p className="text-gray-400 text-sm mt-1">

                  {toast.message}

                </p>

              </div>

              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => removeToast(toast.id)}
                className="text-gray-400 hover:text-white cursor-pointer"
              >

                <X size={20} />

              </button>

            </div>
          )

        })}

      </div>

    </ToastContext.Provider>
  )
}

export function useToast() {

  const context = useContext(ToastContext)

  if (!context) {

    throw new Error(
      'useToast must be used inside ToastProvider'
    )

  }

  return context

}

export default ToastContext
