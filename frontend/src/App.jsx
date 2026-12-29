import { useEffect, useState } from 'react'

const connectionMessages = {
  checking: 'Checking backend connection…',
  connected: 'Connected to the backend.',
  disconnected: 'Disconnected from the backend. Check that it is running, then refresh.',
}

function App() {
  const [connection, setConnection] = useState('checking')

  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 5000)
    let active = true

    async function checkConnection() {
      try {
        const response = await fetch('/api/v1/connectivity', { signal: controller.signal })
        if (!response.ok) {
          throw new Error('Connectivity request failed')
        }

        const data = await response.json()
        if (active) {
          setConnection(data?.status === 'ok' ? 'connected' : 'disconnected')
        }
      } catch {
        if (active) {
          setConnection('disconnected')
        }
      } finally {
        clearTimeout(timeout)
      }
    }

    checkConnection()

    return () => {
      active = false
      clearTimeout(timeout)
      controller.abort()
    }
  }, [])

  return (
    <main>
      <h1>Make My Marriage</h1>
      <p role="status">{connectionMessages[connection]}</p>
    </main>
  )
}

export default App
