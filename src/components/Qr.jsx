import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function Qr({ url }) {
  const [src, setSrc] = useState(null)

  useEffect(() => {
    QRCode.toDataURL(url, { margin: 1, width: 256, color: { dark: '#1a1104', light: '#ffffff' } })
      .then(setSrc)
      .catch(() => setSrc(null))
  }, [url])

  if (!src) return null
  return <img className="qr-img" src={src} alt={`QR code linking to ${url}`} />
}
