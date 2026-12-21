import React from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource/cormorant-garamond/500.css'
import '@fontsource/cormorant-garamond/500-italic.css'
import '@fontsource/noto-sans-devanagari/400.css'
import '@fontsource/noto-sans-devanagari/600.css'
import '@fontsource/kalam/300.css'
import '@fontsource/kalam/400.css'
import './styles/global.css'
import App from './App.jsx'

createRoot(document.getElementById('root')).render(<App />)
