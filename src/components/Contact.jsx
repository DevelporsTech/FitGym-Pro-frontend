import React, { useState } from 'react'
import { MapPin, Phone, Mail, Clock, Send } from 'lucide-react'
import { useGym } from '../context/GymContext'

function Contact() {

  const { settings } = useGym()
  const [message, setMessage] = useState('')

  const inputStyle =
    'w-full bg-[#111111] border border-gray-800 rounded-lg px-4 py-3 text-white outline-none focus:border-(--gym-primary)'

  function handleSubmit(e) {
    e.preventDefault()
    setMessage('Demo only. No message was sent.')
  }

  return (
    <section className="bg-black py-16 px-6 text-white">

      <div className="max-w-6xl mx-auto">

        <div className="text-center mb-10">

          <h2 className="text-4xl font-bold">
            Contact
            <span style={{ color: settings.primaryColor }}>
              {' '}Us
            </span>
          </h2>

          <p className="text-gray-400 mt-3">
            Get in touch with our team
          </p>

        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">

          <div className="space-y-6">

            <h3 className="text-2xl font-bold">
              Get In Touch
            </h3>

            <div className="flex items-center gap-4">

              <MapPin
                size={28}
                style={{ color: settings.primaryColor }}
              />

              <div>
                <h4 className="font-semibold">Location</h4>
                <p className="text-gray-400">
                  {settings.address}
                </p>
              </div>

            </div>

            <div className="flex items-center gap-4">

              <Phone
                size={28}
                style={{ color: settings.primaryColor }}
              />

              <div>
                <h4 className="font-semibold">Phone</h4>
                <p className="text-gray-400">
                  {settings.phone || 'Not available'}
                </p>
              </div>

            </div>

            <div className="flex items-center gap-4">

              <Mail
                size={28}
                style={{ color: settings.primaryColor }}
              />

              <div>
                <h4 className="font-semibold">Email</h4>
                <p className="text-gray-400 wrap-break-word">
                  {settings.email}
                </p>
              </div>

            </div>

            <div className="flex items-center gap-4">

              <Clock
                size={28}
                style={{ color: settings.primaryColor }}
              />

              <div>
                <h4 className="font-semibold">Opening Hours</h4>

                <p className="text-gray-400">
                  {settings.workingDays}
                </p>

                <p className="text-gray-400">
                  {settings.openingTime} - {settings.closingTime}
                </p>
              </div>

            </div>

          </div>

          {/* Contact Form */}

          <form
            onSubmit={handleSubmit}
            className="space-y-4"
          >

            <input
              type="text"
              aria-label="Your name"
              placeholder="Your Name"
              className={inputStyle}
              required
            />

            <input
              type="email"
              aria-label="Your email"
              placeholder="Your Email"
              className={inputStyle}
              required
            />

            <input
              type="text"
              aria-label="Subject"
              placeholder="Subject"
              className={inputStyle}
              required
            />

            <textarea
              aria-label="Your message"
              placeholder="Your Message"
              rows={4}
              className={`${inputStyle} resize-none`}
              required
            />

            <button
              type="submit"
              style={{ backgroundColor: settings.primaryColor }}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-lg font-semibold cursor-pointer hover:opacity-90"
            >
              Send Message
              <Send size={18} />
            </button>

            {message && (
              <p role="status" className="text-yellow-400 text-sm">
                {message}
              </p>
            )}

          </form>

        </div>

        {/* Google Maps Location */}

        <div className="mt-8 overflow-hidden rounded-xl border border-gray-800">

          <iframe
            title="Gym Location"
            src={`https://maps.google.com/maps?q=${encodeURIComponent(settings.address)}&t=&z=15&ie=UTF8&iwloc=&output=embed`}
            className="w-full h-64 border-0"
            loading="lazy"
            allowFullScreen
            referrerPolicy="no-referrer-when-downgrade"
          />

        </div>

      </div>

    </section>
  )
}

export default Contact