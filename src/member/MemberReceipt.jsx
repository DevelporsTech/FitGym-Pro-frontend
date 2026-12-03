
import React from 'react'

import {
  Dumbbell,
  Printer,
  Download,
  X,
  CheckCircle
} from 'lucide-react'

import { useGym } from '../context/GymContext'

function MemberReceipt({ payment, onClose }) {

  const { settings } = useGym()

  if (!payment || payment.status !== 'Paid') {

    return null

  }

  function formatMoney(amount) {

    return `Rs. ${Number(amount).toLocaleString('en-PK')}`

  }

  function handlePrint() {

    window.print()

  }

  return (
    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-4 overflow-y-auto">

      {/* Print Styling */}

      <style>{`

        @media print {

          body * {
            visibility: hidden;
          }

          #member-receipt,
          #member-receipt * {
            visibility: visible;
          }

          #member-receipt {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            max-width: none;
            max-height: none;
            overflow: visible;
            border: none;
            border-radius: 0;
          }

          #member-receipt .no-print {
            display: none !important;
          }

          @page {
            margin: 15mm;
          }

        }

      `}</style>

      <div
        id="member-receipt"
        className="relative bg-white text-gray-900 rounded-2xl w-full max-w-lg max-h-[90dvh] overflow-y-auto p-6 md:p-8"
      >

        {/* Close Button */}

        <button
          type="button"
          aria-label="Close receipt"
          onClick={onClose}
          className="no-print absolute top-4 right-4 text-gray-500 hover:text-black cursor-pointer"
        >

          <X size={24} />

        </button>

        {/* Gym Branding */}

        <div className="text-center">

          {settings.logo ? (

            <img
              src={settings.logo}
              alt="Gym Logo"
              className="w-20 h-20 object-contain mx-auto"
            />

          ) : (

            <Dumbbell
              size={50}
              className="mx-auto"
              style={{ color: settings.primaryColor }}
            />

          )}

          <h1 className="text-3xl font-extrabold mt-4">

            {settings.gymName}

          </h1>

          <p className="text-gray-500 text-sm mt-2">

            {settings.address}

          </p>

          <p className="text-gray-500 text-sm">

            {settings.phone}

          </p>

          <p className="text-gray-500 text-sm">

            {settings.email}

          </p>

        </div>

        {/* Receipt Heading */}

        <div className="border-y border-dashed border-gray-300 py-5 my-6 text-center">

          <h2 className="text-2xl font-bold">

            Payment Receipt

          </h2>

          <p className="text-gray-500 text-xs mt-2">

            Demo Receipt

          </p>

          <div className="inline-flex items-center gap-2 bg-green-100 text-green-700 rounded-full px-4 py-2 text-sm font-semibold mt-3">

            <CheckCircle size={18} />

            Payment Confirmed

          </div>

        </div>

        {/* Receipt Information */}

        <div className="space-y-4 text-sm">

          {[
            ['Receipt ID', payment.id],
            ['Member Name', payment.memberName],
            ['Member ID', payment.memberId],
            ['Record Date', payment.date],
            ['Payment Method', payment.method],
            [
              'Payment Type',
              payment.type === 'Renewal'
                ? 'Membership Renewal'
                : 'Membership Payment'
            ],
            [
              'Membership Plan',
              payment.requestedPlan || 'Not recorded'
            ],
            ['Status', payment.status]
          ].map(([label, value]) => (

            <div
              key={label}
              className="flex justify-between gap-4"
            >

              <span className="text-gray-500">

                {label}

              </span>

              <span className="font-semibold text-right break-all">

                {value}

              </span>

            </div>

          ))}

        </div>

        {/* Total Amount */}

        <div className="border-t border-dashed border-gray-300 mt-6 pt-6">

          <div className="flex items-center justify-between gap-4">

            <h3 className="text-lg font-bold">

              Total Paid

            </h3>

            <h2
              className="text-3xl font-extrabold"
              style={{ color: settings.primaryColor }}
            >

              {formatMoney(payment.amount)}

            </h2>

          </div>

        </div>

        {/* Receipt Footer */}

        <div className="text-center mt-8">

          <p className="font-semibold">

            Thank you for choosing {settings.gymName}!

          </p>

          <p className="text-gray-500 text-xs mt-2">

            Computer-generated demo receipt.

          </p>

          <p className="text-gray-400 text-xs mt-4">

            Powered by FitGym Pro

          </p>

        </div>

        {/* Action Buttons */}

        <div className="no-print grid grid-cols-1 sm:grid-cols-2 gap-3 mt-8">

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 bg-gray-900 text-white rounded-lg py-3 font-semibold cursor-pointer"
          >

            <Printer size={19} />

            Print Receipt

          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex items-center justify-center gap-2 text-white rounded-lg py-3 font-semibold cursor-pointer"
            style={{
              backgroundColor: settings.primaryColor
            }}
          >

            <Download size={19} />

            Save as PDF

          </button>

        </div>

        <p className="no-print text-center text-gray-500 text-xs mt-3">

          Select Save as PDF in your browser's print dialog
          to download the receipt.

        </p>

      </div>

    </div>
  )
}

export default MemberReceipt
