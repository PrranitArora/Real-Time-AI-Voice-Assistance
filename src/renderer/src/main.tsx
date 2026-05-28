import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import Marker from './Marker'
import './index.css'

// Hash routing distinguishes the two windows that load the same bundle.
const isMarker = window.location.hash.replace('#', '') === '/marker'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>{isMarker ? <Marker /> : <App />}</React.StrictMode>
)
