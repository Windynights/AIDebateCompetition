<template>
  <div class="debate-arena" ref="arenaRef">
    <div v-if="phases.length === 0 && !debating" class="arena-empty">
      <div class="arena-empty-icon">
          <svg width="56" height="56" viewBox="0 0 32 32" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
            <path d="M16 3L29 10v14L16 29L3 24V10L16 3Z"/>
            <path d="M12 12l-4 4 4 4" stroke-linecap="round"/>
            <path d="M20 12l4 4-4 4" stroke-linecap="round"/>
          </svg>
        </div>
      <p>配置双方四辩手和裁判后，输入辩题开始标准辩论赛！</p>
    </div>

    <!-- 已完成的阶段 -->
    <div v-for="(phase, pi) in phases" :key="'p'+pi" class="phase-block">
      <div class="phase-label" :class="{ host: phase.messages[0]?.side === 'host' }">{{ phase.name }}</div>

      <div v-for="(msg, mi) in phase.messages" :key="'m'+mi"
        class="message-card" :class="[msg.side, { host: msg.side === 'host' }]">
        <div class="msg-header">
          <span class="msg-role">{{ msg.roleLabel }}</span>
          <span class="msg-model" v-if="msg.model !== '系统'">{{ msg.model }}</span>
        </div>

        <!-- 思维链：已完成的消息默认折叠 -->
        <div v-if="msg.thinking" class="thinking-block">
          <details>
            <summary>思维过程</summary>
            <pre class="thinking-text">{{ msg.thinking }}</pre>
          </details>
        </div>

        <div class="msg-content" v-if="msg.content">
          <div class="markdown-body" v-html="renderMd(msg.content)"></div>
        </div>
        <div v-if="msg.error" class="msg-error-text">{{ msg.error }}</div>
      </div>
    </div>

    <!-- 当前正在输出的消息 -->
    <div v-if="currentMsg" class="phase-block">
      <div class="phase-label current">{{ currentPhaseName }}</div>
      <div class="message-card" :class="currentSide">
        <div class="msg-header">
          <span class="msg-role">{{ currentRoleLabel }}</span>
          <span class="msg-model">{{ currentModel }}</span>
          <span class="msg-streaming">输出中...</span>
        </div>

        <!-- 思维链：有content后自动折叠 -->
        <div v-if="streamThinking" class="thinking-block">
          <details :open="!streamContent">
            <summary>思维过程</summary>
            <pre class="thinking-text">{{ streamThinking }}</pre>
          </details>
        </div>

        <div class="msg-content" v-if="streamContent">
          <div class="markdown-body" v-html="renderMd(streamContent)"></div>
        </div>

        <div v-if="!streamThinking && !streamContent" class="msg-loading">
          <span class="typing-dots"><span>.</span><span>.</span><span>.</span></span>
        </div>
      </div>
    </div>

    <div v-if="debating" class="debate-controls">
      <button class="btn btn-stop" @click="$emit('stop')">停止辩论</button>
    </div>
  </div>
</template>

<script setup>
import { ref, nextTick, watch } from 'vue'

const props = defineProps({
  phases: Array, debating: Boolean,
  currentPhaseName: String, currentSide: String,
  currentRoleLabel: String, currentModel: String,
  streamThinking: String, streamContent: String, currentMsg: Boolean,
})
defineEmits(['stop'])

const arenaRef = ref(null)

watch(
  () => [props.streamContent, props.streamThinking, props.phases?.length],
  () => { nextTick(() => scrollBottom()) },
  { deep: true }
)

function scrollBottom() {
  if (arenaRef.value) arenaRef.value.scrollTop = arenaRef.value.scrollHeight
}

function renderMd(text) {
  if (!text) return ''

  // 1. 转义 HTML 特殊字符
  let html = text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')

  // 2. 提取代码块（```...```）
  const codeBlocks = []
  html = html.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    codeBlocks.push('<pre><code>' + code.trimEnd() + '</code></pre>')
    return '%%CB' + (codeBlocks.length - 1) + '%%'
  })

  // 3. 提取行内代码（`...`）
  const inlineCodes = []
  html = html.replace(/`([^`]+)`/g, (_, code) => {
    inlineCodes.push('<code>' + code + '</code>')
    return '%%IC' + (inlineCodes.length - 1) + '%%'
  })

  // 4. 表格（多行：表头 | 分隔行 | 数据行）
  html = html.replace(/^\|.+\|\n\|[-: |]+\|\n(?:\|.+\|\n?)+/gm, match => {
    const lines = match.trim().split('\n')
    const thead = '<thead><tr>' +
      lines[0].split('|').filter(c => c.trim()).map(c => '<th>' + c.trim() + '</th>').join('') +
      '</tr></thead>'
    const tbody = '<tbody>' +
      lines.slice(2).map(row => {
        const cells = row.split('|').filter(c => c.trim()).map(c => '<td>' + c.trim() + '</td>').join('')
        return '<tr>' + cells + '</tr>'
      }).join('') +
      '</tbody>'
    return '<table>' + thead + tbody + '</table>'
  })

  // 5. 分割线
  html = html.replace(/^(?:---|\*\*\*|___)\s*$/gm, '<hr>')

  // 6. 标题
  html = html.replace(/^### (.+)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.+)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.+)$/gm, '<h1>$1</h1>')

  // 7. 引用块
  html = html.replace(/^&gt; (.+)$/gm, '<blockquote><p>$1</p></blockquote>')

  // 8. 有序列表（2+ 连续条目才触发）
  html = html.replace(/(?:^\d+\.\s+.+\n){2,}(?:^\d+\.\s+.+\n?)*/gm, match => {
    const items = match.trim().split('\n')
      .map(line => '<li>' + line.replace(/^\d+\.\s+/, '') + '</li>').join('')
    return '<ol>' + items + '</ol>'
  })

  // 9. 无序列表（2+ 连续条目才触发）
  html = html.replace(/(?:^-\s+.+\n){2,}(?:^-\s+.+\n?)*/gm, match => {
    const items = match.trim().split('\n')
      .map(line => '<li>' + line.replace(/^-\s+/, '') + '</li>').join('')
    return '<ul>' + items + '</ul>'
  })

  // 10. 删除线
  html = html.replace(/~~(.+?)~~/g, '<del>$1</del>')

  // 11. 粗体（先于斜体，避免 * 冲突）
  html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')

  // 12. 斜体
  html = html.replace(/\*(.+?)\*/g, '<em>$1</em>')

  // 13. 链接 [text](url)
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>')

  // 14. 段落：双换行 → 段落分割；单换行 → 行内换行
  html = html.replace(/\n{2,}/g, '<br><br>')
  html = html.replace(/\n/g, '<br>')

  // 15. 还原行内代码
  html = html.replace(/%%IC(\d+)%%/g, (_, i) => inlineCodes[+i])

  // 16. 还原代码块
  html = html.replace(/%%CB(\d+)%%/g, (_, i) => codeBlocks[+i])

  return html
}
</script>
