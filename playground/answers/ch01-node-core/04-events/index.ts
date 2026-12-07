import type { EventEmitter } from "node:events"

type Listener = (...args: any[]) => void
type Entry = { fn: Listener; once: boolean }

export class MiniEmitter {
  private listeners = new Map<string, Entry[]>()

  on(name: string, fn: Listener): this {
    return this.add(name, fn, false)
  }

  once(name: string, fn: Listener): this {
    return this.add(name, fn, true)
  }

  off(name: string, fn: Listener): this {
    const list = this.listeners.get(name)
    if (!list) return this
    const index = list.findIndex((entry) => entry.fn === fn)
    if (index !== -1) list.splice(index, 1)
    if (list.length === 0) this.listeners.delete(name)
    return this
  }

  emit(name: string, ...args: any[]): boolean {
    const list = this.listeners.get(name)
    if (!list || list.length === 0) {
      if (name === "error") throw args[0]
      return false
    }
    // 复制一份再遍历：监听器里调用 off 或者 once 自动移除，都不会影响这一轮的遍历
    for (const entry of [...list]) {
      if (entry.once) this.off(name, entry.fn)
      entry.fn.apply(this, args)
    }
    return true
  }

  listenerCount(name: string): number {
    return this.listeners.get(name)?.length ?? 0
  }

  private add(name: string, fn: Listener, once: boolean): this {
    const list = this.listeners.get(name) ?? []
    list.push({ fn, once })
    this.listeners.set(name, list)
    return this
  }
}

export function waitForEvent<T = unknown>(
  emitter: EventEmitter,
  name: string,
  timeoutMs: number
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const cleanup = () => {
      clearTimeout(timer)
      emitter.off(name, onEvent)
      emitter.off("error", onError)
    }
    const onEvent = (value: T) => {
      cleanup()
      resolve(value)
    }
    const onError = (err: unknown) => {
      cleanup()
      reject(err)
    }
    const timer = setTimeout(() => {
      cleanup()
      reject(new Error(`timeout waiting for "${name}" after ${timeoutMs}ms`))
    }, timeoutMs)

    emitter.on(name, onEvent)
    emitter.on("error", onError)
  })
}
