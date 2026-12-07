import { describeTodoApi } from "./api-contract"
import { InMemoryTodoStore } from "./store"

describeTodoApi("里程碑：Express 待办事项 API（内存存储）", async () => new InMemoryTodoStore())
