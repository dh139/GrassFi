import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { WalletProvider } from '@/context/WalletContext.jsx'
import App from './App.jsx'
import './index.css'

// ── Service Worker registration ────────────────────────────────
// if ('serviceWorker' in navigator) {
//   window.addEventListener('load', () => {
//     navigator.serviceWorker
//       .register('/sw.js', { scope: '/' })
//       .then((reg) => {
//         console.log('[GrassFi] SW registered:', reg.scope)

//         // Check for updates every 60 seconds
//         setInterval(() => { reg.update() }, 60000)

//         // Notify user when new version is available
//         reg.addEventListener('updatefound', () => {
//           const newWorker = reg.installing
//           if (!newWorker) return
//           newWorker.addEventListener('statechange', () => {
//             if (
//               newWorker.state === 'installed' &&
//               navigator.serviceWorker.controller
//             ) {
//               console.log('[GrassFi] New version available — reload to update')
//             }
//           })
//         })
//       })
//       .catch((err) => {
//         console.warn('[GrassFi] SW registration failed:', err)
//       })
//   })
// }

// ── React mount ────────────────────────────────────────────────
ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter
      future={{
        v7_startTransition:   true,
        v7_relativeSplatPath: true,
      }}
    >
      <WalletProvider>
        <App />
      </WalletProvider>
    </BrowserRouter>
  </React.StrictMode>
)
