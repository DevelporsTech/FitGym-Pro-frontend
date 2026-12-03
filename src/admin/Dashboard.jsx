
import React from 'react'
import {
  Users,
  UserCheck,
  Wallet,
  CalendarCheck,
  ClipboardList,
  UserPlus,
  ArrowUpRight,
  Dumbbell,
  TrendingUp,
  BarChart3,
  RefreshCw
} from 'lucide-react'

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from 'recharts'

import { useGym } from '../context/GymContext'

import { useGymData } from '../context/GymDataContext'

function Dashboard({ setActivePage }) {

  const { settings } = useGym()
  const { members, payments, attendance, plans, trainers, loading, error, refreshData } = useGymData()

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

  const today = dateKey(new Date())
  const currentMonth = today.slice(0, 7)
  const pendingMembers = members.filter(member => member.status === 'Pending').length

  // Calculate Total Members

  const totalMembers = members.length

  // Calculate Active Members

  const activeMembers = members.filter(member => getMemberStatus(member) === 'Active').length
  const expiredMembers = members.filter(member => getMemberStatus(member) === 'Expired').length

  // Calculate Monthly Revenue

  const monthlyRevenue = payments
    .filter(payment =>
      payment.status === 'Paid' &&
      dateKey(payment.approvedAt).startsWith(currentMonth)
    )
    .reduce(
      (total, payment) => total + Number(payment.amount),
      0
    )

  // Calculate Pending Payments

  const pendingPayments = payments
    .filter(payment => payment.status === 'Pending')
    .reduce(
      (total, payment) => total + Number(payment.amount),
      0
    )

  // Today's Attendance

  const todayRecords = attendance.filter(
    record => record.date === today
  )

  const todayAttendance = new Set(
    todayRecords.map(record => record.memberId)
  ).size

  // Total Trainers

  const totalTrainers = trainers.length

  const availableTrainers = trainers.filter(
    trainer => trainer.status === 'Available'
  ).length

  // Total Plans

  const totalPlans = plans.length

  const activePlans = plans.filter(
    plan => plan.status === 'Active'
  ).length

  // Dashboard Statistics

  const stats = [
    {
      title: 'Total Members',
      value: totalMembers,
      description: `${expiredMembers} expired · ${pendingMembers} pending`,
      icon: Users,
      color: 'text-orange-500',
      background: 'bg-orange-500/10',
      page: 'members'
    },
    {
      title: 'Active Members',
      value: activeMembers,
      description: totalMembers
        ? `${Math.round(activeMembers / totalMembers * 100)}% of total members`
        : 'No members yet',
      icon: UserCheck,
      color: 'text-green-500',
      background: 'bg-green-500/10',
      page: 'members'
    },
    {
      title: 'Monthly Revenue',
      value: 'Rs. ' + monthlyRevenue.toLocaleString('en-PK'),
      description: 'Paid payments this month',
      icon: Wallet,
      color: 'text-blue-500',
      background: 'bg-blue-500/10',
      page: 'payments'
    },
    {
      title: "Today's Attendance",
      value: todayAttendance,
      description: 'Unique member check-ins today',
      icon: CalendarCheck,
      color: 'text-yellow-500',
      background: 'bg-yellow-500/10',
      page: 'attendance'
    },
    {
      title: 'Total Trainers',
      value: totalTrainers,
      description: `${availableTrainers} available trainers`,
      icon: Dumbbell,
      color: 'text-purple-500',
      background: 'bg-purple-500/10',
      page: 'trainers'
    },
    {
      title: 'Membership Plans',
      value: totalPlans,
      description: `${activePlans} active plans`,
      icon: ClipboardList,
      color: 'text-teal-500',
      background: 'bg-teal-500/10',
      page: 'plans'
    }
  ]

  // Generate Last Six Months Revenue

  const revenueData = Array.from(
    { length: 6 },
    (_, index) => {

      const date = new Date(Date.UTC(
        Number(today.slice(0, 4)),
        Number(today.slice(5, 7)) - 6 + index,
        1
      ))

      const monthKey = [
        date.getUTCFullYear(),
        String(date.getUTCMonth() + 1).padStart(2, '0')
      ].join('-')

      const revenue = payments
        .filter(payment =>
          payment.status === 'Paid' &&
          dateKey(payment.approvedAt).startsWith(monthKey)
        )
        .reduce(
          (total, payment) =>
            total + Number(payment.amount),
          0
        )

      return {
        month: date.toLocaleDateString('en-GB', {
          month: 'short', timeZone: 'UTC'
        }),
        revenue
      }

    }
  )

  // Dynamic Membership Distribution

  const planNames = [
    ...new Set([
      ...plans.map(plan => plan.name),
      ...members.map(member => member.plan)
    ])
  ]

  const colors = [
    settings.primaryColor,
    '#3b82f6',
    '#22c55e',
    '#a855f7',
    '#eab308',
    '#14b8a6'
  ]

  const membershipData = planNames
    .map((name, index) => ({
      name,
      value: members.filter(
        member => member.plan === name
      ).length,
      color: colors[index % colors.length]
    }))
    .filter(plan => plan.value > 0)

  // Get Recent Members

  const recentMembers = [...members]
    .sort((a, b) =>
      String(b.createdAt || b.joining || '').localeCompare(String(a.createdAt || a.joining || ''))
    )
    .slice(0, 5)

  function formatDate(date) {

    if (!date) return '-'

    const key = dateKey(date)
    if (!key) return '-'
    return new Date(key + 'T00:00:00Z')
      .toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'short',
        year: 'numeric', timeZone: 'UTC'
      })

  }

  function getMemberStatus(member) {

    if (member.status === 'Active' && dateKey(member.expiry) && dateKey(member.expiry) < today) {
      return 'Expired'
    }

    return member.status

  }

  function getStatusStyle(status) {

    if (status === 'Active') {
      return 'bg-green-500/10 text-green-400'
    }

    if (status === 'Expired') {
      return 'bg-red-500/10 text-red-400'
    }

    return 'bg-yellow-500/10 text-yellow-400'

  }

  const cardStyle =
    'bg-[#111418] border border-gray-800 rounded-xl p-5 md:p-6'

  const tooltipStyle = {
    backgroundColor: '#111418',
    border: '1px solid #374151',
    borderRadius: '10px',
    color: '#ffffff'
  }

  if (loading || error) return (
    <div className="p-8 text-center text-gray-400" role="status">
      <p>{loading ? 'Loading dashboard...' : error}</p>
      {!loading && <button onClick={refreshData} className="mt-4 text-orange-500">Try Again</button>}
    </div>
  )

  return (

    <div className="p-4 md:p-8 space-y-8">
      <button type="button" onClick={refreshData} className="flex items-center gap-2 text-gray-400 hover:text-white">
        <RefreshCw size={18} /> Refresh Dashboard
      </button>

      {/* Dashboard Heading */}

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

        <div>

          <h1 className="text-3xl font-bold">

            Dashboard Overview

          </h1>

          <p className="text-gray-400 mt-2">

            Welcome back, Admin! Here's your gym overview.

          </p>

        </div>

        <button
          onClick={() => setActivePage('members')}
          style={{
            backgroundColor: settings.primaryColor
          }}
          className="flex items-center justify-center gap-2 px-5 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90"
        >

          <UserPlus size={20} />

          Manage Members

        </button>

      </div>

      {/* Statistics Cards */}

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">

        {stats.map(stat => (

          <button
            key={stat.title}
            onClick={() => setActivePage(stat.page)}
            className={`${cardStyle} text-left hover:border-orange-500/50 transition-colors cursor-pointer`}
          >

            <div className="flex justify-between items-start mb-5">

              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.background}`}>

                <stat.icon
                  size={24}
                  className={stat.color}
                />

              </div>

              <ArrowUpRight
                size={19}
                className="text-gray-500"
              />

            </div>

            <p className="text-gray-400 text-sm">

              {stat.title}

            </p>

            <h2 className="text-3xl font-black mt-2">

              {stat.value}

            </h2>

            <p className="text-gray-500 text-xs mt-3">

              {stat.description}

            </p>

          </button>

        ))}

      </div>

      {/* Charts Section */}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">

        {/* Revenue Chart */}

        <div className={`${cardStyle} xl:col-span-2 min-w-0`}>

          <div className="flex items-center justify-between mb-8">

            <div>

              <h2 className="text-xl font-bold">

                Revenue Overview

              </h2>

              <p className="text-gray-500 text-sm mt-2">

                Approved payments over the last six months

              </p>

            </div>

            <TrendingUp
              size={25}
              style={{
                color: settings.primaryColor
              }}
            />

          </div>

          <div className="w-full h-72">

            <ResponsiveContainer width="100%" height="100%">

              <BarChart data={revenueData}>

                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="#252a30"
                  vertical={false}
                />

                <XAxis
                  dataKey="month"
                  stroke="#9ca3af"
                  tickLine={false}
                  axisLine={false}
                />

                <YAxis
                  stroke="#9ca3af"
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={value =>
                    value >= 1000
                      ? `${value / 1000}k`
                      : value
                  }
                />

                <Tooltip
                  contentStyle={tooltipStyle}
                  labelStyle={{ color: '#ffffff' }}
                  cursor={{ fill: '#ffffff08' }}
                  formatter={value => [
                    'Rs. ' + Number(value).toLocaleString('en-PK'),
                    'Revenue'
                  ]}
                />

                <Bar
                  dataKey="revenue"
                  fill={settings.primaryColor}
                  radius={[6, 6, 0, 0]}
                  maxBarSize={50}
                />

              </BarChart>

            </ResponsiveContainer>

          </div>

        </div>

        {/* Membership Distribution */}

        <div className={`${cardStyle} min-w-0`}>

          <h2 className="text-xl font-bold">

            Membership Distribution

          </h2>

          <p className="text-gray-500 text-sm mt-2">

            All members by membership plan

          </p>

          {membershipData.length > 0 ? (

            <>

              <div className="w-full h-60">

                <ResponsiveContainer width="100%" height="100%">

                  <PieChart>

                    <Pie
                      data={membershipData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius="55%"
                      outerRadius="80%"
                      paddingAngle={4}
                      stroke="none"
                    >

                      {membershipData.map(plan => (

                        <Cell
                          key={plan.name}
                          fill={plan.color}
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

              <div className="space-y-4">

                {membershipData.map(plan => (

                  <div
                    key={plan.name}
                    className="flex items-center justify-between gap-3"
                  >

                    <div className="flex items-center gap-3">

                      <div
                        className="w-3 h-3 rounded-full shrink-0"
                        style={{
                          backgroundColor: plan.color
                        }}
                      />

                      <span className="text-gray-400 text-sm">

                        {plan.name}

                      </span>

                    </div>

                    <span className="font-semibold">

                      {plan.value}

                    </span>

                  </div>

                ))}

              </div>

            </>

          ) : (

            <div className="h-60 flex flex-col items-center justify-center text-gray-500 gap-4">

              <BarChart3 size={45} />

              No membership data yet

            </div>

          )}

        </div>

      </div>

      {/* Payment Summary */}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">

        <div className={cardStyle}>

          <Wallet
            size={28}
            className="text-green-500"
          />

          <p className="text-gray-400 mt-4">

            Total Recorded Payments

          </p>

          <h2 className="text-3xl font-bold mt-3">

            Rs. {payments
              .filter(payment => payment.status === 'Paid')
              .reduce(
                (total, payment) =>
                  total + Number(payment.amount),
                0
              )
              .toLocaleString('en-PK')}

          </h2>

          <p className="text-gray-500 text-sm mt-3">

            All-time paid revenue

          </p>

        </div>

        <div className={cardStyle}>

          <Wallet
            size={28}
            className="text-yellow-500"
          />

          <p className="text-gray-400 mt-4">

            Pending Payments

          </p>

          <h2 className="text-3xl font-bold mt-3">

            Rs. {pendingPayments.toLocaleString('en-PK')}

          </h2>

          <button
            onClick={() => setActivePage('payments')}
            className="text-orange-500 text-sm font-semibold mt-3 cursor-pointer hover:underline"
          >

            View Payment Records

          </button>

        </div>

      </div>

      {/* Recent Members Table */}

      <div className={cardStyle}>

        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">

          <div>

            <h2 className="text-xl font-bold">

              Recent Members

            </h2>

            <p className="text-gray-500 text-sm mt-2">

              Latest membership registrations

            </p>

          </div>

          <button
            onClick={() => setActivePage('members')}
            style={{
              color: settings.primaryColor
            }}
            className="font-semibold text-sm cursor-pointer hover:underline"
          >

            View All Members

          </button>

        </div>

        <div className="overflow-x-auto">

          <table className="w-full text-left whitespace-nowrap">

            <thead className="bg-[#090b0e] text-gray-400 text-sm">

              <tr>

                <th className="p-4">Member ID</th>
                <th className="p-4">Member Name</th>
                <th className="p-4">Plan</th>
                <th className="p-4">Joining Date</th>
                <th className="p-4">Status</th>

              </tr>

            </thead>

            <tbody>

              {recentMembers.map(member => (

                <tr
                  key={member.id}
                  className="border-b border-gray-800 hover:bg-white/5 transition-colors"
                >

                  <td className="p-4 text-gray-400 text-sm">

                    {member.id}

                  </td>

                  <td className="p-4">

                    <div className="flex items-center gap-3">

                      <div className="w-10 h-10 rounded-full bg-orange-500/10 text-orange-500 flex items-center justify-center font-bold">

                        {(member.name || 'Member').charAt(0).toUpperCase()}

                      </div>

                      <span className="font-medium text-sm">

                        {member.name}

                      </span>

                    </div>

                  </td>

                  <td className="p-4 text-gray-300 text-sm">

                    {member.plan}

                  </td>

                  <td className="p-4 text-gray-400 text-sm">

                    {formatDate(member.joining)}

                  </td>

                  <td className="p-4">

                    <span className={`px-3 py-1.5 rounded-full text-xs font-semibold ${getStatusStyle(getMemberStatus(member))}`}>

                      {getMemberStatus(member)}

                    </span>

                  </td>

                </tr>

              ))}

            </tbody>

          </table>

          {recentMembers.length === 0 && (

            <div className="text-center py-12 text-gray-500">

              <Users
                size={40}
                className="mx-auto mb-4"
              />

              No members registered yet

            </div>

          )}

        </div>

      </div>

      {/* Quick Actions */}

      <div className={cardStyle}>

        <h2 className="text-xl font-bold mb-6">

          Quick Actions

        </h2>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">

          {[
            {
              name: 'Manage Members',
              icon: UserPlus,
              page: 'members'
            },
            {
              name: 'Record Payment',
              icon: Wallet,
              page: 'payments'
            },
            {
              name: 'Mark Attendance',
              icon: CalendarCheck,
              page: 'attendance'
            },
            {
              name: 'View Reports',
              icon: BarChart3,
              page: 'reports'
            }
          ].map(action => (

            <button
              key={action.page}
              onClick={() => setActivePage(action.page)}
              className="bg-[#090b0e] border border-gray-800 hover:border-orange-500 rounded-xl p-5 flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors"
            >

              <action.icon
                size={28}
                style={{
                  color: settings.primaryColor
                }}
              />

              <span className="text-sm font-medium">

                {action.name}

              </span>

            </button>

          ))}

        </div>

      </div>

    </div>

  )

}

export default Dashboard
