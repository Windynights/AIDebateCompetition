<template>
  <div class="app-root">
    <header class="app-header">
      <h1>&#9878; 赛博斗蛐蛐 <span class="subtitle">标准辩论赛</span></h1>
      <p class="tagline">正方 vs 反方 · 四对四团队辩论 · AI 裁判判决</p>
    </header>

    <div class="main-layout">
      <aside class="sidebar">
        <div class="sidebar-scroll">
          <TeamPanel side="affirmative" v-model="affirmativeCfg" @connected="(v) => affConnected=v" />
          <div class="vs-divider">VS</div>
          <TeamPanel side="negative" v-model="negativeCfg" @connected="(v) => negConnected=v" />
          <div class="vs-divider judge-divider">&#9878;</div>
          <JudgePanel v-model="judgeCfg" @connected="(v) => judgeConnected=v" />
        </div>
      </aside>

      <main class="debate-main">
        <div class="topic-section">
          <div class="topic-input-row">
            <input v-model="topic" type="text" class="topic-input"
              placeholder="输入辩题，例如：人工智能是否应当拥有法律人格？"
              :disabled="debating" @keydown.enter="startDebate" />
            <button class="btn btn-start" :disabled="!canStart || debating" @click="startDebate">
              {{ debating ? '比赛进行中...' : '开始比赛' }}
            </button>
          </div>
          <div class="topic-options">
            <label>自由辩论轮数：</label>
            <select v-model.number="freeRounds" :disabled="debating">
              <option :value="2">2 轮</option><option :value="3">3 轮</option>
              <option :value="4">4 轮</option><option :value="5">5 轮</option>
            </select>
          </div>
        </div>

        <DebateArena
          :phases="phases" :debating="debating"
          :current-phase-name="currentPhaseName" :current-side="currentSide"
          :current-role-label="currentRoleLabel" :current-model="currentModel"
          :stream-thinking="streamThinking" :stream-content="streamContent"
          :current-msg="!!currentSide" @stop="stopDebate"
        />
      </main>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import TeamPanel from './components/TeamPanel.vue'
import JudgePanel from './components/JudgePanel.vue'
import DebateArena from './components/DebateArena.vue'
import { useStreamChat } from './composables/useStreamChat.js'

const { streamChat } = useStreamChat()

// ========= 持久化存储 =========
const LS_KEY = 'debate_config_v1'

function loadConfig() {
  try {
    const raw = localStorage.getItem(LS_KEY)
    if (raw) return JSON.parse(raw)
  } catch { /* 数据损坏则忽略 */ }
  return null
}

function saveConfig(data) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(data)) } catch {}
}

// 从 localStorage 恢复配置，未保存时使用默认值
const saved = loadConfig()

// ========= 配置 =========
const affirmativeCfg = ref(saved?.affirmative || { apiUrl:'', apiKey:'', modelList:[], debaters:[] })
const negativeCfg = ref(saved?.negative || { apiUrl:'', apiKey:'', modelList:[], debaters:[] })
const judgeCfg = ref(saved?.judge || { apiUrl:'', apiKey:'', model:'', modelList:[], systemPrompt:'' })
const affConnected = ref(false); const negConnected = ref(false); const judgeConnected = ref(false)

// 任一配置变化 → 自动保存到 localStorage
watch(
  [affirmativeCfg, negativeCfg, judgeCfg],
  () => {
    saveConfig({
      affirmative: affirmativeCfg.value,
      negative: negativeCfg.value,
      judge: judgeCfg.value,
    })
  },
  { deep: true }
)

// ========= 状态 =========
const topic = ref(''); const freeRounds = ref(3); const debating = ref(false)
const phases = ref([])
const currentPhaseName = ref(''); const currentSide = ref(null)
const currentRoleLabel = ref(''); const currentModel = ref('')
const streamThinking = ref(''); const streamContent = ref('')
let abortController = null

const canStart = computed(() => topic.value.trim() && affConnected.value && negConnected.value && judgeConnected.value)

// ========= 辩手工具 =========
function getDebaterModel(side, role) {
  const cfg = side === 'affirmative' ? affirmativeCfg.value : negativeCfg.value
  const d = (cfg.debaters||[]).find(x => x.role === role)
  return (d && d.model) || cfg.modelList?.[0]?.id || ''
}
function getDebaterPrompt(side, role) {
  const cfg = side === 'affirmative' ? affirmativeCfg.value : negativeCfg.value
  const d = (cfg.debaters||[]).find(x => x.role === role)
  return (d && d.systemPrompt) || (d && d.defaultPrompt) || ''
}
function getSideCfg(side) { return side === 'affirmative' ? affirmativeCfg.value : negativeCfg.value }
function sideName(s) { return s === 'affirmative' ? '正方' : '反方' }

// ========= 阶段指令 =========
const PHASE_MSG = {
  speech_affirmative: '现在是【陈词阶段】。请进行立论/立证陈词，阐述你的核心观点和论据。',
  speech_negative: '现在是【陈词阶段】。请进行立论/立证陈词，阐述你的核心观点和论据。',
  question_affirmative: '现在是【攻辩阶段-质询】。请向对方辩手提出犀利质询问题，设计封闭式问题迫使对方暴露论证弱点。注意：你只能提问，不要陈述观点。',
  question_negative: '现在是【攻辩阶段-质询】。请向对方辩手提出犀利质询问题，设计封闭式问题迫使对方暴露论证弱点。注意：你只能提问，不要陈述观点。',
  answer: '现在是【攻辩阶段-回答】。请回答对方三辩的质询问题。注意：你只能回答问题和进行必要辩护，不能反问对方。',
  summary_affirmative: '现在是【攻辩阶段-小结】。请对刚才的质询和对方的回答进行总结，指出对方回答中的矛盾、回避和逻辑漏洞。',
  summary_negative: '现在是【攻辩阶段-小结】。请对刚才的质询和对方的回答进行总结，指出对方回答中的矛盾、回避和逻辑漏洞。',
  free_affirmative: '现在是【自由辩论】阶段。请针对对方最新发言进行快速反驳并推进己方论点。反应敏捷、言辞简洁有力。',
  free_negative: '现在是【自由辩论】阶段。请针对对方最新发言进行快速反驳并推进己方论点。反应敏捷、言辞简洁有力。',
  closing_affirmative: '现在是【总结陈词】。请进行全场总结：梳理核心论点、回应反方攻击、指出反方论证缺陷、升华主题，给出最有说服力的收官发言。',
  closing_negative: '现在是【总结陈词】。请进行全场总结：梳理核心论点、回应正方攻击、指出正方论证缺陷、升华主题，给出最有说服力的收官发言。',
}

// ========= 辩论流程 =========
async function startDebate() {
  if (!canStart.value || debating.value) return
  debating.value = true; phases.value = []
  streamThinking.value = ''; streamContent.value = ''

  try {
    // 1. 开场环节
    if (!debating.value) return
    addHostMsg('主持人开场', '各位评委、各位辩手，欢迎来到赛博斗蛐蛐辩论赛！\n\n本次辩论的辩题是：【' + topic.value + '】。\n\n正方将就此辩题进行论证，反方将予以反驳。\n\n现在，辩论正式开始！首先进入【陈词阶段】，有请正方一辩进行开篇立论。')

    // 2. 陈词阶段
    if (!debating.value) return
    await runPhase('陈词阶段', [
      { side:'affirmative', role:'一辩', ptype:'speech' },
      { side:'negative', role:'一辩', ptype:'speech' },
      { side:'affirmative', role:'二辩', ptype:'speech' },
      { side:'negative', role:'二辩', ptype:'speech' },
    ])

    // 3. 攻辩阶段
    if (!debating.value) return
    await runCrossExam()

    // 4. 自由辩论
    if (!debating.value) return
    await runFreeDebate()

    // 5. 总结陈词
    if (!debating.value) return
    await runPhase('总结陈词', [
      { side:'affirmative', role:'四辩', ptype:'closing' },
      { side:'negative', role:'四辩', ptype:'closing' },
    ])

    // 6. 评判环节
    if (!debating.value) return
    await runJudge()
  } finally {
    debating.value = false; currentSide.value = null
    streamThinking.value = ''; streamContent.value = ''
  }
}

async function runPhase(name, steps) {
  currentPhaseName.value = name
  for (const s of steps) {
    if (!debating.value) break
    await runSpeaker(s.side, s.role, s.ptype)
  }
}

async function runCrossExam() {
  currentPhaseName.value = '攻辩阶段'

  // 正方三辩提问 → 反方二辩回答
  if (!debating.value) return
  const q1 = await runQuestion('affirmative', '三辩', 'negative', '二辩')

  // 反方三辩提问 → 正方二辩回答
  if (!debating.value) return
  const q2 = await runQuestion('negative', '三辩', 'affirmative', '二辩')

  // 正方三辩攻辩小结
  if (!debating.value) return
  await runSpeaker('affirmative', '三辩', 'summary')

  // 反方三辩攻辩小结
  if (!debating.value) return
  await runSpeaker('negative', '三辩', 'summary')
}

async function runQuestion(askerSide, askerRole, answerSide, answerRole) {
  // 提问
  await runSpeaker(askerSide, askerRole, 'question')

  // 获取刚才提问的内容
  const lastMsg = getLastMessage()
  const questionText = lastMsg ? lastMsg.content : ''

  // 回答
  await runSpeaker(answerSide, answerRole, 'answer', questionText)
}

async function runFreeDebate() {
  currentPhaseName.value = '自由辩论'
  for (let i = 0; i < freeRounds.value; i++) {
    if (!debating.value) break
    await runSpeaker('affirmative', '三辩', 'free')
    if (!debating.value) break
    await runSpeaker('negative', '三辩', 'free')
  }
}

async function runJudge() {
  currentPhaseName.value = '评判环节'
  const cfg = judgeCfg.value
  currentSide.value = 'judge'; currentRoleLabel.value = '裁判'
  currentModel.value = cfg.model
  streamThinking.value = ''; streamContent.value = ''

  // 构建完整记录
  let transcript = '辩题：' + topic.value + '\n\n'
  for (const p of phases.value) {
    transcript += '=== ' + p.name + ' ===\n'
    for (const m of p.messages) {
      transcript += '【' + m.roleLabel + '】\n' + m.content + '\n\n'
    }
  }

  const sp = cfg.systemPrompt || '你是辩论赛裁判。请按以下步骤评判：\n1. 逐一点评每位辩手表现\n2. 对比双方整体表现（论点质量、逻辑严密性、论据充分性、反驳有效性、语言表达、团队协作）\n3. 明确指出双方优缺点\n4. 宣布获胜方并详细说明理由'

  const messages = [
    { role:'system', content: sp },
    { role:'user', content: transcript + '\n\n请作为裁判对以上辩论进行评判。先给出详细评语，最后明确宣布获胜方。' },
  ]

  abortController = new AbortController()
  const tBuf = []; const cBuf = []

  try {
    for await (const chunk of streamChat(cfg, messages, abortController.signal)) {
      if (chunk.type === 'thinking') { tBuf.push(chunk.text); streamThinking.value = tBuf.join('') }
      else if (chunk.type === 'content') { cBuf.push(chunk.text); streamContent.value = cBuf.join(''); await nextTick() }
      else if (chunk.type === 'error') { saveMsg('judge', cBuf.join(''), tBuf.join(''), chunk.text, '裁判', cfg.model); return }
      else if (chunk.type === 'done') break
    }
  } catch (e) {
    saveMsg('judge', cBuf.join(''), tBuf.join(''), e.message, '裁判', cfg.model); return
  }
  fallbackThinkingToContent(tBuf, cBuf)
  saveMsg('judge', cBuf.join(''), tBuf.join(''), null, '裁判', cfg.model)
}

async function runSpeaker(side, role, ptype, extraContext) {
  const scfg = getSideCfg(side)
  const model = getDebaterModel(side, role)
  const roleLabel = sideName(side) + role

  currentSide.value = side; currentRoleLabel.value = roleLabel
  currentModel.value = model
  streamThinking.value = ''; streamContent.value = ''

  const basePrompt = getDebaterPrompt(side, role)
  const key = ptype + '_' + side
  const phaseInstr = PHASE_MSG[key] || PHASE_MSG[ptype] || '请进行辩论发言。'

  const messages = [
    { role:'system', content: basePrompt || phaseInstr },
  ]

  const ctx = buildContext()
  if (ctx) messages.push({ role:'user', content: ctx })

  let userMsg = phaseInstr + '\n\n辩题：' + topic.value + '\n\n'
  if (extraContext) {
    userMsg += '对方提问内容：\n' + extraContext + '\n\n请回答。'
  } else {
    userMsg += '请发言。'
  }
  messages.push({ role:'user', content: userMsg })

  abortController = new AbortController()
  const tBuf = []; const cBuf = []

  try {
    for await (const chunk of streamChat(
      { apiUrl:scfg.apiUrl, apiKey:scfg.apiKey, model }, messages, abortController.signal
    )) {
      if (chunk.type === 'thinking') { tBuf.push(chunk.text); streamThinking.value = tBuf.join('') }
      else if (chunk.type === 'content') { cBuf.push(chunk.text); streamContent.value = cBuf.join(''); await nextTick() }
      else if (chunk.type === 'error') { saveMsg(side, cBuf.join(''), tBuf.join(''), chunk.text, roleLabel, model); return }
      else if (chunk.type === 'done') break
    }
  } catch (e) {
    saveMsg(side, cBuf.join(''), tBuf.join(''), e.message, roleLabel, model); return
  }

  // 关键修复：如果只有 thinking 没有 content，降级 thinking 为 content
  fallbackThinkingToContent(tBuf, cBuf)
  saveMsg(side, cBuf.join(''), tBuf.join(''), null, roleLabel, model)
}

function fallbackThinkingToContent(tBuf, cBuf) {
  if (tBuf.length > 0 && cBuf.join('').trim() === '') {
    // 思考模型只输出 reasoning，没有 content → 把 reasoning 降级为 content
    cBuf.push(tBuf.join(''))
    // 保留 thinking 但清空标记让它折叠
  }
}

function buildContext() {
  const all = []
  for (const p of phases.value) for (const m of p.messages) all.push(m)
  if (all.length === 0) return ''
  let ctx = '以下是辩论到目前为止的发言记录：\n\n'
  for (const m of all) ctx += '【' + m.roleLabel + '】：' + m.content + '\n\n'
  return ctx
}

function getLastMessage() {
  for (let i = phases.value.length - 1; i >= 0; i--) {
    const msgs = phases.value[i].messages
    if (msgs.length > 0) return msgs[msgs.length - 1]
  }
  return null
}

function saveMsg(side, content, thinking, error, roleLabel, model) {
  const msg = { side, roleLabel, model, content, thinking, error: error || null }
  let lp = phases.value[phases.value.length - 1]
  if (!lp || lp.name !== currentPhaseName.value) {
    lp = { name: currentPhaseName.value, messages: [] }
    phases.value.push(lp)
  }
  lp.messages.push(msg)
  currentSide.value = null
  streamThinking.value = ''; streamContent.value = ''
}

function addHostMsg(title, content) {
  phases.value.push({
    name: '开场环节',
    messages: [{ side:'host', roleLabel:'主持人', model:'系统', content, thinking:'', error:null }],
  })
}

function stopDebate() {
  debating.value = false
  if (abortController) { abortController.abort(); abortController = null }
  currentSide.value = null
}
</script>
