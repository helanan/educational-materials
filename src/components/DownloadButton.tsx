'use client'

import { useState } from 'react'
import { Download } from 'lucide-react'
interface DownloadButtonProps {
  purchaseId: string
  title: string
}

export default function DownloadButton({ purchaseId, title }: DownloadButtonProps) {
  const [loading, setLoading] = useState(false)

  const handleDownload = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/purchases/download?purchaseId=${encodeURIComponent(purchaseId)}`)
      if (!response.ok) throw new Error('Download failed.')
      const { url } = await response.json()
      const a = document.createElement('a')
      a.href = url
      a.download = title
      a.click()
    } catch {
      alert('Download failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <button
      onClick={handleDownload}
      disabled={loading}
      className="bg-brand-600 text-white px-4 py-2 rounded-lg font-semibold flex items-center gap-2 hover:bg-brand-700 transition-colors disabled:opacity-50 shrink-0"
    >
      <Download className="h-4 w-4" />
      {loading ? 'Loading…' : 'Download'}
    </button>
  )
}
