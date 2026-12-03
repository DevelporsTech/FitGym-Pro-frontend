
import React from 'react'

import {
  AlertTriangle,
  RefreshCw
} from 'lucide-react'

class ErrorBoundary extends React.Component {

  constructor(props) {

    super(props)

    this.state = {
      hasError: false
    }

  }

  static getDerivedStateFromError() {

    return {
      hasError: true
    }

  }

  componentDidCatch(error, errorInfo) {

    console.error('FitGym Pro Error:', error, errorInfo)

  }

  render() {

    if (this.state.hasError) {

      return (
        <div className="min-h-screen bg-[#090b0e] text-white flex items-center justify-center p-6">

          <div className="text-center max-w-md">

            <AlertTriangle
              size={70}
              className="text-orange-500 mx-auto"
            />

            <h1 className="text-3xl font-bold mt-6">

              Something Went Wrong

            </h1>

            <p className="text-gray-400 mt-4">

              An unexpected error occurred.
              Please reload the application.

            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-orange-500 px-6 py-3 rounded-lg font-semibold flex items-center gap-3 mx-auto mt-7 cursor-pointer"
            >

              <RefreshCw size={20} />

              Reload Application

            </button>

          </div>

        </div>
      )

    }

    return this.props.children

  }
}

export default ErrorBoundary
