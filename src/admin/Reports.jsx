
import React, { useState } from 'react'
import {
  Wallet,
  Users,
  Clock,
  CalendarCheck,
  Download,
  BarChart3,
  RefreshCw
} from 'lucide-react'

import {
  BarChart,
  Bar,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from 'recharts'

import { useGymData } from '../context/GymDataContext'
import { useGym } from '../context/GymContext'

function Reports() {

  const { members, payments, attendance, refreshData, loading, error } = useGymData()
  const { settings } = useGym()

  function dateKey(value) {
    if (!value) return ''
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
    const date = new Date(value)
    if (Number.isNaN(date.getTime())) return ''
    const parts = new Intl.DateTimeFormat('en-CA', {
      timeZone: 'Asia/Karachi', year: 'numeric', month: '2-digit', day: '2-digit'
    }).formatToParts(date)
    return ['year', 'month', 'day'].map(type => parts.find(p => p.type === type).value).join('-')
  }

  function paymentMonth(payment) {
    return dateKey(payment.status === 'Paid' ? payment.approvedAt : payment.date).slice(0, 7)
  }

  function planName(member) {
    return typeof member.plan === 'object' ? member.plan?.name || 'No Plan' : member.plan || 'No Plan'
  }

  const [selectedMonth, setSelectedMonth] = useState('All')

  // Currency Formatting

  function formatMoney(amount) {

    return 'Rs. ' + Number(amount).toLocaleString('en-PK')

  }

  // Available Report Months

  const availableMonths = [...new Set([
    ...payments.filter(p => p.status === 'Paid' || p.status === 'Pending').map(paymentMonth),
    ...attendance.map(record => dateKey(record.date).slice(0, 7))
  ])].filter(Boolean).sort().reverse()

  // Filter Payments

  const filteredPayments = payments.filter(payment =>

    (payment.status === 'Paid' || payment.status === 'Pending') &&
    Boolean(paymentMonth(payment)) &&
    (selectedMonth === 'All' || paymentMonth(payment) === selectedMonth)

  )

  // Filter Attendance

  const filteredAttendance = attendance.filter(record =>

    Boolean(dateKey(record.date)) &&
    (selectedMonth === 'All' || dateKey(record.date).startsWith(selectedMonth))

  )

  // Calculate Total Revenue

  const totalRevenue = filteredPayments
    .filter(payment => payment.status === 'Paid')
    .reduce(
      (total, payment) => total + Number(payment.amount),
      0
    )

  // Calculate Pending Fees

  const pendingFees = filteredPayments
    .filter(payment => payment.status === 'Pending')
    .reduce(
      (total, payment) => total + Number(payment.amount),
      0
    )

  // Active Members

  const activeMembers = members.filter(
    member => member.status === 'Active'
  ).length

  // Statistics Cards

  const stats = [
    {
      title: 'Total Revenue',
      value: formatMoney(totalRevenue),
      icon: Wallet,
      color: 'text-green-500',
      background: 'bg-green-500/10'
    },
    {
      title: 'Pending Fees',
      value: formatMoney(pendingFees),
      icon: Clock,
      color: 'text-yellow-500',
      background: 'bg-yellow-500/10'
    },
    {
      title: 'Current Total Members',
      value: members.length,
      icon: Users,
      color: 'text-orange-500',
      background: 'bg-orange-500/10'
    },
    {
      title: 'Attendance Visits',
      value: filteredAttendance.length,
      icon: CalendarCheck,
      color: 'text-blue-500',
      background: 'bg-blue-500/10'
    }
  ]

  // Revenue Chart Data

  const revenueByMonth = {}

  filteredPayments.forEach(payment => {

    const month = paymentMonth(payment)

    if (!revenueByMonth[month]) {

      revenueByMonth[month] = {
        month,
        revenue: 0,
        pending: 0
      }

    }

    if (payment.status === 'Paid') {

      revenueByMonth[month].revenue += Number(payment.amount)

    } else if (payment.status === 'Pending') {

      revenueByMonth[month].pending += Number(payment.amount)

    }

  })

  const revenueData = Object.values(revenueByMonth)
    .sort((a, b) => a.month.localeCompare(b.month))
    .map(item => ({
      ...item,
      name: new Date(item.month + '-01T00:00:00')
        .toLocaleDateString('en-US', {
          month: 'short',
          year: 'numeric'
        })
    }))

  // Membership Distribution

  const colors = [settings.primaryColor, '#3b82f6', '#22c55e', '#a855f7', '#eab308', '#14b8a6']
  const membershipData = [...new Set(members.map(planName))].map((name, index) => ({
    name,
    value: members.filter(member => planName(member) === name).length,
    color: colors[index % colors.length]
  }))

  // Attendance Chart Data

  const attendanceByDate = {}

  filteredAttendance.forEach(record => {

    const date = dateKey(record.date)
    attendanceByDate[date] = (attendanceByDate[date] || 0) + 1

  })

  const attendanceData = Object.entries(attendanceByDate)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, visits]) => ({
      date,
      name: new Date(date + 'T00:00:00')
        .toLocaleDateString('en-US', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        }),
      visits
    }))

  // Payment Method Summary

  const paymentMethods = [
    'Cash',
    'JazzCash',
    'EasyPaisa',
    'Bank Transfer'
  ]

  const paymentMethodData = paymentMethods.map(method => {

    const records = filteredPayments.filter(
      payment =>
        payment.method === method &&
        payment.status === 'Paid'
    )

    return {
      method,
      transactions: records.length,
      amount: records.reduce(
        (total, payment) => total + Number(payment.amount),
        0
      )
    }

  })

  // Membership Status Summary

  const membershipStatus = [
    {
      name: 'Active',
      value: activeMembers,
      color: 'bg-green-500'
    },
    {
      name: 'Expired',
      value: members.filter(
        member => member.status === 'Expired'
      ).length,
      color: 'bg-red-500'
    },
    {
      name: 'Pending',
      value: members.filter(
        member => member.status === 'Pending'
      ).length,
      color: 'bg-yellow-500'
    }
  ]

  // Export Report as CSV

  function exportReport() {

    if (loading || error) return

    const rows = [
      ['FitGym Pro - Analytics Report'],
      ['Report Period', selectedMonth],
      ['Revenue basis', 'Payment approval date (Pakistan time)'],
      ['Membership counts', 'Current snapshot, not historical'],
      ['Metric', 'Value'],
      ['Total Revenue (PKR)', totalRevenue],
      ['Pending Fees (PKR)', pendingFees],
      ['Current Total Members', members.length],
      ['Current Active Members', activeMembers],
      ['Attendance Visits', filteredAttendance.length],
      [],
      ['Payment Method', 'Transactions', 'Received PKR'],
      ...paymentMethodData.map(item => [
        item.method,
        item.transactions,
        item.amount
      ]),
      [],
      ['Month', 'Revenue PKR', 'Pending PKR'],
      ...revenueData.map(item => [
        item.month,
        item.revenue,
        item.pending
      ]),
      [],
      ['Attendance Date', 'Visits'],
      ...attendanceData.map(item => [
        item.date,
        item.visits
      ])
    ]

    const csvContent = rows.map(row =>

      row.map(value =>

        '"' + String(typeof value === 'string' && /^[\s]*[=+@-]/.test(value) ? "'" + value : value).replace(/"/g, '""') + '"'

      ).join(',')

    ).join('\r\n')

    const blob = new Blob(
      ['\uFEFF', csvContent],
      { type: 'text/csv;charset=utf-8;' }
    )

    const url = URL.createObjectURL(blob)

    const link = document.createElement('a')

    link.href = url

    link.download =
      `fitgym-report-${selectedMonth}.csv`

    document.body.appendChild(link)

    link.click()

    link.remove()

    setTimeout(() => URL.revokeObjectURL(url), 1000)

  }

  // Chart Tooltip Styling

  const tooltipStyle = {
    backgroundColor: '#111418',
    border: '1px solid #374151',
    borderRadius: '10px',
    color: '#ffffff'
  }

  if (loading || error) return (
    <div className="p-4 md:p-8 text-white">
      <h1 className="text-3xl font-bold">Reports & Analytics</h1>
      <p role="status" className="mt-4 text-gray-400">{loading ? 'Loading reports...' : error}</p>
      <button type="button" disabled={loading} onClick={() => refreshData()} className="mt-4 px-5 py-3 border border-gray-700 rounded-lg disabled:opacity-50">Retry / Refresh Reports</button>
    </div>
  )

  return (

    <div className="p-4 md:p-8">

      {/* Page Heading */}

      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 mb-8">

        <div>

          <h1 className="text-3xl font-bold">
            Reports & Analytics
          </h1>

          <p className="text-gray-400 mt-2">
            Monitor your gym performance and revenue. Membership counts show current status, regardless of the selected month.
          </p>

        </div>

        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => refreshData()} className="border border-gray-700 rounded-lg px-4 py-3 flex items-center gap-2 cursor-pointer">
            <RefreshCw size={18} /> Refresh Reports
          </button>

          <select
            value={selectedMonth}
            onChange={e => setSelectedMonth(e.target.value)}
            aria-label="Report month"
            className="bg-[#111418] border border-gray-800 rounded-lg px-4 py-3 outline-none cursor-pointer"
          >

            <option value="All">All Time</option>

            {availableMonths.map(month => (

              <option key={month} value={month}>

                {new Date(month + '-01T00:00:00')
                  .toLocaleDateString('en-US', {
                    month: 'long',
                    year: 'numeric'
                  })}

              </option>

            ))}

          </select>

          <button
            onClick={exportReport}
            style={{ backgroundColor: settings.primaryColor }}
            className="hover:opacity-90 text-white px-5 py-3 rounded-lg font-semibold flex items-center gap-2 cursor-pointer"
          >

            <Download size={20} />

            Export CSV

          </button>

        </div>

      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5 mb-8">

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

            <h2 className="text-2xl font-bold mt-2">
              {stat.value}
            </h2>

          </div>

        ))}

      </div>

      {/* Revenue and Membership Charts */}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 mb-8">

        {/* Revenue Chart */}

        <div className="xl:col-span-2 min-w-0 bg-[#111418] border border-gray-800 rounded-xl p-6">

          <h2 className="text-xl font-bold">
            Revenue Overview
          </h2>

          <p className="text-gray-400 text-sm mt-1 mb-6">
            Approved revenue by approval month; currently pending fees by request month
          </p>

          {revenueData.length > 0 ? (

            <div className="h-80">

              <ResponsiveContainer width="100%" height="100%">

                <BarChart data={revenueData}>

                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#252a30"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="name"
                    stroke="#9ca3af"
                    fontSize={12}
                  />

                  <YAxis
                    stroke="#9ca3af"
                    fontSize={12}
                  />

                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#ffffff' }}
                    formatter={value => formatMoney(value)}
                    cursor={{ fill: '#ffffff08' }}
                  />

                  <Bar
                    dataKey="revenue"
                    name="Received"
                    fill={settings.primaryColor}
                    radius={[5, 5, 0, 0]}
                  />

                  <Bar
                    dataKey="pending"
                    name="Pending"
                    fill="#eab308"
                    radius={[5, 5, 0, 0]}
                  />

                </BarChart>

              </ResponsiveContainer>

            </div>

          ) : (

            <div className="h-80 flex flex-col items-center justify-center text-gray-500">

              <BarChart3 size={45} />

              <p className="mt-4">
                No payment records available
              </p>

            </div>

          )}

          <div className="flex flex-wrap justify-center gap-5 mt-4 text-sm text-gray-400">

            <div className="flex items-center gap-2">

              <span className="w-3 h-3 rounded-full " style={{ backgroundColor: settings.primaryColor }} />

              Received

            </div>

            <div className="flex items-center gap-2">

              <span className="w-3 h-3 rounded-full bg-yellow-500" />

              Pending

            </div>

          </div>

        </div>

        {/* Membership Distribution */}

        <div className="min-w-0 bg-[#111418] border border-gray-800 rounded-xl p-6">

          <h2 className="text-xl font-bold">
            Membership Plans
          </h2>

          <p className="text-gray-400 text-sm mt-1">
            Current member distribution
          </p>

          {members.length > 0 ? (

            <div className="h-64">

              <ResponsiveContainer width="100%" height="100%">

                <PieChart>

                  <Pie
                    data={membershipData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="55%"
                    outerRadius="80%"
                    paddingAngle={3}
                    stroke="none"
                  >

                    {membershipData.map(item => (

                      <Cell
                        key={item.name}
                        fill={item.color}
                      />

                    ))}

                  </Pie>

                  <Tooltip
                    contentStyle={tooltipStyle}
                    itemStyle={{ color: '#ffffff' }}
                  />

                </PieChart>

              </ResponsiveContainer>

            </div>

          ) : (

            <div className="h-64 flex items-center justify-center text-gray-500">

              No members available

            </div>

          )}

          <div className="space-y-4">

            {membershipData.map(item => (

              <div
                key={item.name}
                className="flex items-center justify-between"
              >

                <div className="flex items-center gap-3">

                  <span
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: item.color }}
                  />

                  <span className="text-gray-400 text-sm">

                    {item.name}

                  </span>

                </div>

                <span className="font-semibold">

                  {item.value}

                </span>

              </div>

            ))}

          </div>

        </div>

      </div>

      {/* Attendance Chart */}

      <div className="bg-[#111418] border border-gray-800 rounded-xl p-6 mb-8">

        <h2 className="text-xl font-bold">
          Attendance Overview
        </h2>

        <p className="text-gray-400 text-sm mt-1 mb-6">
          Daily recorded member visits
        </p>

        {attendanceData.length > 0 ? (

          <div className="h-80">

            <ResponsiveContainer width="100%" height="100%">

              <LineChart data={attendanceData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#252a30"
                  vertical={false}
                />

                <XAxis
                  dataKey="name"
                  stroke="#9ca3af"
                  fontSize={12}
                />

                <YAxis
                  stroke="#9ca3af"
                  allowDecimals={false}
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  itemStyle={{ color: '#ffffff' }}
                />

                <Line
                  type="monotone"
                  dataKey="visits"
                  name="Member Visits"
                  stroke={settings.primaryColor}
                  strokeWidth={3}
                  dot={{
                    r: 5,
                    fill: settings.primaryColor
                  }}
                  activeDot={{ r: 7 }}
                />

              </LineChart>

            </ResponsiveContainer>

          </div>

        ) : (

          <div className="h-64 flex flex-col items-center justify-center text-gray-500">

            <CalendarCheck size={45} />

            <p className="mt-4">
              No attendance records yet
            </p>

            <p className="text-sm mt-2">
              Check in members to generate attendance reports
            </p>

          </div>

        )}

      </div>

      {/* Payment and Member Summaries */}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">

        {/* Payment Methods */}

        <div className="bg-[#111418] border border-gray-800 rounded-xl overflow-hidden">

          <div className="p-6 border-b border-gray-800">

            <h2 className="text-xl font-bold">
              Payment Methods
            </h2>

            <p className="text-gray-400 text-sm mt-1">
              Received payments by method
            </p>

          </div>

          <div className="overflow-x-auto">

            <table className="w-full text-left whitespace-nowrap">

              <thead className="bg-[#090b0e] text-gray-400 text-sm">

                <tr>

                  <th className="p-4">Method</th>

                  <th className="p-4">Transactions</th>

                  <th className="p-4">Amount</th>

                </tr>

              </thead>

              <tbody>

                {paymentMethodData.map(item => (

                  <tr
                    key={item.method}
                    className="border-t border-gray-800"
                  >

                    <td className="p-4 font-medium">

                      {item.method}

                    </td>

                    <td className="p-4 text-gray-400">

                      {item.transactions}

                    </td>

                    <td className="p-4 text-green-400 font-semibold">

                      {formatMoney(item.amount)}

                    </td>

                  </tr>

                ))}

              </tbody>

            </table>

          </div>

        </div>

        {/* Membership Status */}

        <div className="bg-[#111418] border border-gray-800 rounded-xl p-6">

          <h2 className="text-xl font-bold">
            Membership Status
          </h2>

          <p className="text-gray-400 text-sm mt-1 mb-8">
            Current membership overview
          </p>

          <div className="space-y-7">

            {membershipStatus.map(item => {

              const percentage = members.length
                ? Math.round(
                    item.value / members.length * 100
                  )
                : 0

              return (

                <div key={item.name}>

                  <div className="flex justify-between items-center mb-3">

                    <span className="text-gray-300">

                      {item.name}

                    </span>

                    <span className="font-semibold">

                      {item.value} ({percentage}%)

                    </span>

                  </div>

                  <div className="w-full h-3 bg-gray-800 rounded-full overflow-hidden">

                    <div
                      className={`h-full rounded-full transition-all duration-500 ${item.color}`}
                      style={{
                        width: `${percentage}%`
                      }}
                    />

                  </div>

                </div>

              )

            })}

          </div>

        </div>

      </div>

    </div>

  )

}

export default Reports
