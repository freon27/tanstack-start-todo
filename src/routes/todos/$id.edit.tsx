import { createFileRoute, notFound } from '@tanstack/react-router'
import { eq } from 'drizzle-orm'
import { createServerFn } from '@tanstack/react-start'
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import TodoForm from '@/components/todo-form'
import { todos } from '@/db/schema'
import { db } from '@/db'

const loaderFn = createServerFn({ method: 'GET' })
  .inputValidator((data: { id: string }) => data)
  .handler(async ({ data }) => {
    const todo = await db.query.todos.findFirst({
      where: eq(todos.id, data.id),
    })

    if (!todo) {
      throw notFound()
    }

    return todo
  })

export const Route = createFileRoute('/todos/$id/edit')({
  component: RouteComponent,
  loader: async ({ params }) => {
    return loaderFn({ data: params })
  },
})

function RouteComponent() {
  const todo = Route.useLoaderData()

  return (
    <Card>
      <CardHeader>
        <CardTitle>Edit Todo</CardTitle>
        {/* <CardDescription>
          Create a new task to add to your todo list
        </CardDescription> */}
      </CardHeader>
      <CardContent>
        <TodoForm todo={todo} />
      </CardContent>
    </Card>
  )
}
