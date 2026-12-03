
export function calculateExpiry(currentExpiry, duration) {

  const today = new Date()

  today.setHours(0, 0, 0, 0)

  const expiry = currentExpiry
    ? new Date(`${currentExpiry}T00:00:00`)
    : today

  const startDate = expiry > today
    ? new Date(expiry)
    : new Date(today)

  startDate.setDate(
    startDate.getDate() + Number(duration)
  )

  const year = startDate.getFullYear()

  const month = String(
    startDate.getMonth() + 1
  ).padStart(2, '0')

  const day = String(
    startDate.getDate()
  ).padStart(2, '0')

  return `${year}-${month}-${day}`

}
