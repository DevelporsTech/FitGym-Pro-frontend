
import React from 'react'
import Hero from '../components/Hero'
import Features from '../components/Features'

function Home({ setPage }) {
  return (
    <div>
      <Hero setPage={setPage} />
      <Features />
    </div>
  )
}

export default Home
