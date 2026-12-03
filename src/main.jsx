
import React from 'react'
import ReactDOM from 'react-dom/client'

import App from './App'
import './index.css'

// Context Providers

import { AuthProvider } from './context/AuthContext'
import { GymProvider } from './context/GymContext'
import { GymDataProvider } from './context/GymDataContext'
import { ToastProvider } from './context/ToastContext'

// Error Boundary

import ErrorBoundary from './components/ErrorBoundary'

// Render Application

ReactDOM.createRoot(
  document.getElementById('root')
).render(

  <React.StrictMode>

    <ErrorBoundary>

      <AuthProvider>

        <GymProvider>

          <GymDataProvider>

            <ToastProvider>

              <App />

            </ToastProvider>

          </GymDataProvider>

        </GymProvider>

      </AuthProvider>

    </ErrorBoundary>

  </React.StrictMode>

)
