import { createApp } from "./app"
import { InMemoryTodoStore } from "./store"

const port = Number(process.env.PORT ?? 3000)

createApp({ store: new InMemoryTodoStore(), corsOrigins: ["http://localhost:5173"] }).listen(port, () => {
  console.log(`Todo API listening on http://localhost:${port}`)
})
