import type { EventEmitter } from "node:events"

type Listener = (...args: any[]) => void

/**
 * 手写一个简化版的 EventEmitter，理解 Node 里大量 API（stream、http server）背后的发布订阅模式。
 * 要求：
 * - on(name, fn)：注册监听，返回 this 以支持链式调用
 * - once(name, fn)：只触发一次
 * - off(name, fn)：移除监听（对 once 注册的函数也要能用原函数移除）
 * - emit(name, ...args)：按注册顺序同步调用；有监听者返回 true，否则 false
 * - 特例：emit("error", err) 时如果没有任何监听者，要直接 throw err（Node 原生行为）
 * - listenerCount(name)
 * 内部用什么数据结构存监听器由你决定。
 */
export class MiniEmitter {
  on(name: string, fn: Listener): this {
    throw new Error("TODO")
  }

  once(name: string, fn: Listener): this {
    throw new Error("TODO")
  }

  off(name: string, fn: Listener): this {
    throw new Error("TODO")
  }

  emit(name: string, ...args: any[]): boolean {
    throw new Error("TODO")
  }

  listenerCount(name: string): number {
    throw new Error("TODO")
  }
}

/**
 * 等待一个事件发生，把事件的第一个参数作为 Promise 的结果。
 * - 超过 timeoutMs 还没发生就 reject（错误信息包含 "timeout"）
 * - 期间如果 emitter 发出 "error" 事件，就以该错误 reject
 * - 无论成功失败，都要把自己注册的监听器和定时器清理干净（测试会检查 listenerCount）
 * 这里的 emitter 是 Node 原生的 EventEmitter。
 */
export function waitForEvent<T = unknown>(
  emitter: EventEmitter,
  name: string,
  timeoutMs: number
): Promise<T> {
  throw new Error("TODO")
}
