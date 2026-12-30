import { useEffect, useState } from 'react'

const connectionMessages = {
  checking: 'Checking backend connection… The server may take a moment to wake up.',
  connected: 'Connected to the backend.',
  disconnected: 'Disconnected from the backend. Try again to check the connection.',
}

function App() {
  const [connection, setConnection] = useState('checking')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), 20000)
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
  }, [attempt])

  function retryConnection() {
    setConnection('checking')
    setAttempt(previous => previous + 1)
  }

  return (
    <main>
      <h1>Make My Marriage</h1>
      <p role="status">{connectionMessages[connection]}</p>
      {connection !== 'connected' && (
        <button type="button" disabled={connection === 'checking'} onClick={retryConnection}>
          Retry
        </button>
      )}
    </main>
  )
}

export default App
