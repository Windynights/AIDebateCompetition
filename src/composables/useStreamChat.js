/**
 * 流式聊天 composable
 * 兼容 OpenAI/Anthropic 格式的 API
 * 支持 thinking/reasoning_content 思维链展示
 */

export function useStreamChat() {
  /**
   * 获取模型列表
   * @param {string} apiUrl - API 基础地址 (如 https://api.openai.com)
   * @param {string} apiKey - API Key
   * @returns {Promise<Array<{id: string, name?: string}>>}
   */
  async function fetchModels(apiUrl, apiKey) {
    const url = normalizeUrl(apiUrl) + '/models'
    const resp = await fetch(url, {
      headers: buildHeaders(apiKey),
    })
    if (!resp.ok) {
      const err = await resp.text().catch(() => '')
      throw new Error(`获取模型列表失败 (${resp.status}): ${err}`)
    }
    const data = await resp.json()
    // 兼容 OpenAI / Anthropic 等不同返回格式
    const models = data.data || data.models || data || []
    return models
      .map(m => ({ id: m.id || m.name || m, name: m.name || m.id || String(m) }))
      .filter(m => typeof m.id === 'string')
      .sort((a, b) => a.id.localeCompare(b.id))
  }

  /**
   * 流式对话 - 返回 async generator
   * 每次 yield 一个 chunk: { type: 'thinking'|'content'|'done'|'error', text: string }
   */
  async function* streamChat(config, messages, signal) {
    const url = normalizeUrl(config.apiUrl) + '/chat/completions'
    const body = {
      model: config.model,
      messages,
      stream: true,
      temperature: config.temperature ?? 0.7,
      top_p: config.top_p ?? 0.9,
      frequency_penalty: config.frequency_penalty ?? 0,
      presence_penalty: config.presence_penalty ?? 0,
      ...(config.extraBody || {}),
    }

    let hasContent = false

    let response
    try {
      response = await fetch(url, {
        method: 'POST',
        headers: {
          ...buildHeaders(config.apiKey),
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal,
      })
    } catch (e) {
      if (e.name === 'AbortError') {
        yield { type: 'done', hasContent }
        return
      }
      yield { type: 'error', text: '请求失败: ' + e.message }
      return
    }

    if (!response.ok) {
      const errText = await response.text().catch(() => '')
      yield { type: 'error', text: `API 错误 (${response.status}): ${errText}` }
      return
    }

    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let buffer = ''

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        buffer += decoder.decode(value, { stream: true })
        const lines = buffer.split('\n')
        // 最后一个可能不完整，保留
        buffer = lines.pop() || ''

        for (const line of lines) {
          const trimmed = line.trim()
          if (!trimmed || !trimmed.startsWith('data:')) continue

          const jsonStr = trimmed.slice(5).trim()
          if (jsonStr === '[DONE]') {
            yield { type: 'done' }
            return
          }

          try {
            const parsed = JSON.parse(jsonStr)
            const delta = parseDelta(parsed)

            if (delta.reasoning) {
              yield { type: 'thinking', text: delta.reasoning }
            }
            if (delta.content) {
              hasContent = true
              yield { type: 'content', text: delta.content }
            }
          } catch {
            // 忽略解析失败的 JSON
          }
        }
      }
    } catch (e) {
      if (e.name === 'AbortError') {
        yield { type: 'done', hasContent }
        return
      }
      yield { type: 'error', text: '流读取错误: ' + e.message }
      return
    } finally {
      reader.releaseLock()
    }

    yield { type: 'done', hasContent }
  }

  /**
   * 从 SSE chunk 中提取 delta
   * 兼容多种 API 格式
   */
  function parseDelta(parsed) {
    const result = { content: '', reasoning: '' }

    // Anthropic 格式优先判断: content_block_start / content_block_delta
    // （某些代理会在 OpenAI 风格端点返回 Anthropic 格式事件）
    if (parsed.type === 'content_block_start' || parsed.type === 'content_block_delta') {
      const d = parsed.delta || parsed.content_block || {}
      const blockType = d.type || (parsed.content_block && parsed.content_block.type) || ''
      if (blockType === 'thinking_delta' || blockType === 'thinking') {
        result.reasoning = d.thinking || d.text || ''
      } else if (blockType === 'text_delta' || blockType === 'text') {
        result.content = d.text || ''
      } else if (d.text) {
        result.content = d.text
      }
      return result
    }

    // OpenAI 标准格式: choices[0].delta
    const choice = (parsed.choices || [])[0]
    if (choice) {
      const delta = choice.delta || choice.message || {}

      // 思维链/推理内容（DeepSeek-R1、Qwen thinking 等）
      const reasoning =
        delta.reasoning_content ||
        delta.reasoning ||
        delta.thinking ||
        delta.thought ||
        ''

      const content = delta.content || ''

      // 关键修复：reasoning 和 content 互斥
      // 思考模型在思考阶段只输出 reasoning，输出阶段只输出 content
      // 某些 API 代理可能在同一个 chunk 中同时返回非空值，必须互斥处理
      if (reasoning) {
        result.reasoning = reasoning
        // 思考阶段：显式清空 content，防止混入
        result.content = ''
      } else if (content) {
        result.content = content
        // 输出阶段：显式清空 reasoning，防止串扰
        result.reasoning = ''
      }
    }

    return result
  }

  function normalizeUrl(url) {
    // 仅去除尾部斜杠，保留完整路径（含 /v1）
    return url.replace(/\/+$/, '')
  }

  function buildHeaders(apiKey) {
    const headers = {}
    if (apiKey) {
      headers['Authorization'] = 'Bearer ' + apiKey
      headers['x-api-key'] = apiKey
    }
    return headers
  }

  return { fetchModels, streamChat }
}
