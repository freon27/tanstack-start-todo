import { Link, createFileRoute, useRouter } from '@tanstack/react-router'
import { createServerFn, useServerFn } from '@tanstack/react-start'
import { EditIcon, ListTodoIcon, PlusIcon, Trash2Icon } from 'lucide-react'

import z from 'zod'
import { desc, eq } from 'drizzle-orm'
import { startTransition, useState } from 'react'
import { db } from '@/db'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Checkbox } from '@/components/ui/checkbox'
import { cn } from '@/lib/utils'
import { ActionButton } from '@/components/ui/action-button'
import { todos } from '@/db/schema'
import { LocalCountButton } from '@/components/local-count-button'

const serverLoader = createServerFn({
  method: 'GET',
}).handler(() => {
  console.log('server fn called')
  return db.query.todos.findMany({ orderBy: desc(todos.createdAt) })
})

export const Route = createFileRoute('/')({
  component: App,
  loader: () => {
    return serverLoader()
  },
})

function App() {
  const data = Route.useLoaderData()

  const completedCount = data.filter((todo) => todo.isCompleted).length
  const totalCount = data.length

  return (
    <div className="min-h-screen container space-y-8">
      <div className="flex justify-between items-center gap-4">
        <div className="space-y-2">
          {totalCount > 0 && (
            <Badge variant="outline">
              {completedCount} of {totalCount} completed
            </Badge>
          )}
        </div>

        <div>
          <Button size="sm" asChild>
            <Link to="/todos/new">
              <PlusIcon /> Add Todo
            </Link>
          </Button>
        </div>
      </div>

      <LocalCountButton />

      <TodoListTable todos={data} />
    </div>
  )
}

function TodoListTable({
  todos,
}: {
  todos: Array<{
    id: string
    name: string
    isCompleted: boolean
    createdAt: Date
  }>
}) {
  if (todos.length === 0) {
    return (
      <Empty className="border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <ListTodoIcon />
          </EmptyMedia>
          <EmptyTitle>No todos yet</EmptyTitle>
          <EmptyDescription>
            Get started by creating a new todo.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild>
            <Link to="/todos/new">
              <PlusIcon /> Add Todo
            </Link>
          </Button>
        </EmptyContent>
      </Empty>
    )
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead></TableHead>
          <TableHead>Task</TableHead>

          <TableHead>Created At</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {todos.map((todo) => (
          <TodoTableRow key={todo.id} {...todo} />
        ))}
      </TableBody>
    </Table>
  )
}

const deleteFn = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().min(1) }))
  .handler(async ({ data }) => {
    await db.delete(todos).where(eq(todos.id, data.id))

    return { error: false }
  })

const toggleComplete = createServerFn({ method: 'POST' })
  .inputValidator(z.object({ id: z.string().min(1), complete: z.boolean() }))
  .handler(async ({ data }) => {
    await db
      .update(todos)
      .set({ isCompleted: data.complete })
      .where(eq(todos.id, data.id))

    return { error: false }
  })

function TodoTableRow({
  id,
  name,
  isCompleted,
  createdAt,
}: Readonly<{
  id: string
  name: string
  isCompleted: boolean
  createdAt: Date
}>) {
  const deleteServerFn = useServerFn(deleteFn)
  const toggleCompleteServerFn = useServerFn(toggleComplete)
  const [localCompletion, setLocalCompletion] = useState(isCompleted)

  const router = useRouter()

  return (
    <TableRow
      onClick={(e) => {
        const target = e.target as HTMLElement
        if (target.closest('[data-actions]')) {
          return
        }

        setLocalCompletion(!localCompletion)

        startTransition(async () => {
          await toggleCompleteServerFn({
            data: { id, complete: !isCompleted },
          })
          router.invalidate()
        })
      }}
    >
      <TableCell>
        <Checkbox checked={localCompletion} />
      </TableCell>
      <TableCell
        className={cn(
          'font-medium',
          isCompleted && 'text-muted-foreground line-through',
        )}
      >
        {name}
      </TableCell>
      <TableCell className="text-sm text-muted-foreground">
        {formatDate(createdAt)}
      </TableCell>
      <TableCell data-actions>
        <Button variant="ghost" size="sm" asChild>
          <Link to="/todos/$id/edit" params={{ id }}>
            <EditIcon />
          </Link>
        </Button>
        <ActionButton
          variant="destructiveGhost"
          size="sm"
          action={async () => {
            const res = await deleteServerFn({ data: { id } })
            router.invalidate()
            return res
          }}
        >
          <Trash2Icon />
        </ActionButton>
      </TableCell>
    </TableRow>
  )
}

function formatDate(date: Date) {
  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'short',
  }).format(date)
}
