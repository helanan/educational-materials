'use client'

import { useState } from 'react'
import { ShoppingCart } from 'lucide-react'

interface BuyButtonProps {
  productId: string
  price: number
}

export default function BuyButton({ productId, price }: BuyButtonProps) {
  const [loading, setLoading] = useState(false)

  const handlePurchase = async () => {
    setLoading(true)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId }),
      })
      const { url, error } = await res.json()
      if (!res.ok || !url) {
        alert(error ?? 'Checkout is unavailable.')
        return
      }
      window.location.assign(url)
    } catch {
      alert('Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handlePurchase}
      disabled={loading}
      className="w-full bg-brand-600 text-white py-4 rounded-xl font-bold text-lg flex items-center justify-center gap-2 hover:bg-brand-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    >
      <ShoppingCart className="h-5 w-5" />
      {loading ? 'Processing…' : `Buy for $${price.toFixed(2)}`}
    </button>
  )
}
