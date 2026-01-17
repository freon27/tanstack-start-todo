import { useRef, useState } from 'react'
import { z } from 'zod'
import { redirect } from '@tanstack/react-router'
import { PlusIcon } from 'lucide-react'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import { Input } from './ui/input'
import { Button } from './ui/button'
import { LoadingSwap } from './ui/loading-swap'
import type { FormEvent } from 'react'
import { db } from '@/db'
import { todos } from '@/db/schema'
import { eq } from 'drizzle-orm'

const addTodo = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ name: z.string().min(1) }))
  .handler(async ({ data }) => {
    // Simulate a server-side operation
    await db.insert(todos).values({
      name: data.name,
      isCompleted: false,
    })

    throw redirect({ to: '/' })
  })

const updateTodo = createServerFn({
  method: 'POST',
})
  .inputValidator(z.object({ id: z.string().uuid(), name: z.string().min(1) }))
  .handler(async ({ data }) => {
    // Simulate a server-side operation
    await db.update(todos).set({ name: data.name }).where(eq(todos.id, data.id))

    throw redirect({ to: '/' })
  })

function TodoForm({
  todo,
}: {
  todo?: { id: string; name: string; isCompleted: boolean }
}) {
  const nameRef = useRef<HTMLInputElement>(null)
  const [isLoading, setIsLoading] = useState(false)
  const addTodoFn = useServerFn(addTodo)
  const updateTodoFn = useServerFn(updateTodo)

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const name = nameRef.current?.value
    if (!name) return

    setIsLoading(true)
    if (todo) {
      await updateTodoFn({ data: { id: todo.id, name } })
        .catch((error) => {
          console.error('Failed to update todo:', error)
          setIsLoading(false)
        })
        .finally(() => {
          setIsLoading(false)
        })
    } else {
      await addTodoFn({ data: { name } })
        .catch((error) => {
          console.error('Failed to add todo:', error)
          setIsLoading(false)
        })
        .finally(() => {
          setIsLoading(false)
        })
    }
  }

  return (
    <form className="flex gap-2" onSubmit={handleSubmit}>
      <Input
        ref={nameRef}
        placeholder="Todo name"
        className="flex-1"
        aria-label="name"
        defaultValue={todo?.name}
      />
      <Button type="submit" className="ml-2">
        <LoadingSwap isLoading={isLoading} className="flex gap-2 items-center">
          {todo === undefined ? (
            <>
              <PlusIcon /> Add Todo
            </>
          ) : (
            'Update'
          )}
        </LoadingSwap>
      </Button>
    </form>
  )
}

export default TodoForm
