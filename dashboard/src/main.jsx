import React from 'react'
import ReactDOM from 'react-dom/client'
import { Mesurer } from 'mesurer'
import App from './App.jsx'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
    <Mesurer />
  </React.StrictMode>,
)
