import { use, useEffect, useState } from 'react'
import { createClientOnlyFn } from '@tanstack/react-start'
import { ClientOnly } from '@tanstack/react-router'
import { Button } from './ui/button'

export function LocalCountButton() {
  return (
    <ClientOnly
      fallback={
        <Button variant="outline" size="sm" disabled>
          Local Count...
        </Button>
      }
    >
      <ClientSection />
    </ClientOnly>
  )
}

function ClientSection() {
  const [count, setCount] = useState(loadCountFromLocalStorage)

  useEffect(() => {
    const storedCount = localStorage.getItem('local-count')
    if (storedCount) {
      setCount(Number.parseInt(storedCount))
    }
  }, [])

  useEffect(() => {
    localStorage.setItem('local-count', String(count))
  }, [count])

  return (
    <Button variant="outline" size="sm" onClick={() => setCount((c) => c + 1)}>
      Local Count: {count}
    </Button>
  )
}

const loadCountFromLocalStorage = createClientOnlyFn(() => {
  const storedCount = localStorage.getItem('local-count')
  return storedCount ? Number.parseInt(storedCount) : 0
})
