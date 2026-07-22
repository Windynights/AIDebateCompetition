<template>
  <div class="app-root">
    <!-- ===== 顶部导航栏 ===== -->
    <header class="top-bar">
      <div class="top-bar-left">
        <!-- Logo SVG: 六边形内的对立箭头 -->
        <div class="logo-icon">
          <svg width="28" height="28" viewBox="0 0 32 32" fill="none">
            <path d="M16 3L29 10v14L16 29L3 24V10L16 3Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
            <path d="M12 12l-4 4 4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M20 12l4 4-4 4" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </div>
        <div class="logo-text">
          <h1 class="logo-title">赛博斗蛐蛐</h1>
          <span class="logo-sub">标准辩论赛</span>
        </div>
      </div>

      <div class="top-bar-center">
        <p class="top-tagline">正方 vs 反方 · 四对四团队辩论 · AI 裁判判决</p>
      </div>

      <div class="top-bar-right">
        <!-- 三个微型状态指示灯 -->
        <div class="status-mini-dots">
          <span class="mini-dot affirm" :class="{ on: affConnected }" title="正方"></span>
          <span class="mini-dot neg" :class="{ on: negConnected }" title="反方"></span>
          <span class="mini-dot judge" :class="{ on: judgeConnected }" title="裁判"></span>
        </div>
        <!-- 齿轮配置按钮 -->
        <button class="gear-btn" @click="modalVisible = true" :disabled="debating" title="团队与裁判配置">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
          </svg>
        </button>
        <!-- 主题切换按钮 -->
        <button class="theme-toggle" @click="toggleTheme" :title="theme === 'dark' ? '切换到白天模式' : '切换到深色模式'">
          <!-- 太阳图标 -->
          <svg v-if="theme === 'dark'" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
          <!-- 月亮图标 -->
          <svg v-else width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        </button>
      </div>
    </header>

    <!-- ===== 主体 ===== -->
    <main class="main-content">
      <div class="topic-section">
        <div class="topic-input-row">
          <input v-model="topic" type="text" class="topic-input"
            placeholder="输入辩题，例如：人工智能是否应当拥有法律人格？"
            :disabled="debating" @keydown.enter="startDebate" />
          <button class="btn btn-start" :disabled="!canStart || debating" @click="startDebate">
            <!-- 闪电 SVG -->
            <svg v-if="!debating" width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M13 2L3 14h8l-2 8 10-12h-8l2-8z"/>
            </svg>
            <span v-if="!debating">开始比赛</span>
            <span v-else class="btn-loading">
              <span class="spinner-sm"></span> 比赛进行中...
            </span>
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

    <!-- ===== 统一配置模态框 ===== -->
    <Teleport to="body">
      <transition name="modal">
        <div v-if="modalVisible" class="modal-overlay" @click.self="modalVisible = false">
          <div class="modal-card" @click.stop>
            <!-- 头部 -->
            <div class="modal-header">
              <div class="modal-header-left">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="3"/>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
                </svg>
                <h2 class="modal-title">团队与裁判配置</h2>
              </div>
              <button class="modal-close" @click="modalVisible = false" title="关闭">
                <svg width="20" height="20" viewBox="0 0 20 20" fill="none">
                  <path d="M5 5l10 10M15 5l-10 10" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </button>
            </div>

            <!-- Tab 导航 -->
            <nav class="modal-tabs">
              <button
                class="modal-tab"
                :class="{ active: activeTab === 'affirmative' }"
                @click="activeTab = 'affirmative'"
              >
                <span class="tab-dot affirm"></span>
                正方团队
                <span class="tab-badge" :class="{ ok: affConnected }">{{ affConnected ? '已配置' : '未配置' }}</span>
              </button>
              <button
                class="modal-tab"
                :class="{ active: activeTab === 'negative' }"
                @click="activeTab = 'negative'"
              >
                <span class="tab-dot neg"></span>
                反方团队
                <span class="tab-badge" :class="{ ok: negConnected }">{{ negConnected ? '已配置' : '未配置' }}</span>
              </button>
              <button
                class="modal-tab"
                :class="{ active: activeTab === 'judge' }"
                @click="activeTab = 'judge'"
              >
                <span class="tab-dot judge"></span>
                裁判
                <span class="tab-badge" :class="{ ok: judgeConnected }">{{ judgeConnected ? '已配置' : '未配置' }}</span>
              </button>
              <div class="tab-indicator" :class="activeTab"></div>
            </nav>

            <!-- Tab 内容 -->
            <div class="modal-body">
              <div class="tab-panel" :class="{ active: activeTab === 'affirmative' }">
                <TeamPanel
                  v-if="activeTab === 'affirmative'"
                  side="affirmative"
                  :modelValue="affirmativeCfg"
                  @update:modelValue="v => affirmativeCfg = v"
                />
              </div>
              <div class="tab-panel" :class="{ active: activeTab === 'negative' }">
                <TeamPanel
                  v-if="activeTab === 'negative'"
                  side="negative"
                  :modelValue="negativeCfg"
                  @update:modelValue="v => negativeCfg = v"
                />
              </div>
              <div class="tab-panel" :class="{ active: activeTab === 'judge' }">
                <JudgePanel
                  v-if="activeTab === 'judge'"
                  :modelValue="judgeCfg"
                  @update:modelValue="v => judgeCfg = v"
                />
              </div>
            </div>
          </div>
        </div>
      </transition>
    </Teleport>
  </div>
</template>

<script setup>
import { ref, computed, nextTick, watch } from 'vue'
import TeamPanel from './components/TeamPanel.vue'
import JudgePanel from './components/JudgePanel.vue'
import DebateArena from './components/DebateArena.vue'
import { useStreamChat } from './composables/useStreamChat.js'

const { streamChat } = useStreamChat()

// ========= 主题 =========
const theme = ref(localStorage.getItem('debate_theme') || 'dark')
function applyTheme() {
  document.documentElement.setAttribute('data-theme', theme.value)
  localStorage.setItem('debate_theme', theme.value)
}
function toggleTheme() {
  theme.value = theme.value === 'dark' ? 'light' : 'dark'
  applyTheme()
}
applyTheme() // 初始化

// ========= 模态框 =========
const modalVisible = ref(false)
const activeTab = ref('affirmative') // 'affirmative' | 'negative' | 'judge'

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

const saved = loadConfig()

// ========= 配置 =========
const affirmativeCfg = ref(saved?.affirmative || { apiUrl:'', apiKey:'', modelList:[], debaters:[] })
const negativeCfg = ref(saved?.negative || { apiUrl:'', apiKey:'', modelList:[], debaters:[] })
const judgeCfg = ref(saved?.judge || { apiUrl:'', apiKey:'', model:'', modelList:[], temperature:0.7, topP:0.9, frequencyPenalty:0, presencePenalty:0 })

// 连接状态（基于已保存的配置计算）
const affConnected = computed(() => !!(affirmativeCfg.value.apiUrl && affirmativeCfg.value.apiKey))
const negConnected = computed(() => !!(negativeCfg.value.apiUrl && negativeCfg.value.apiKey))
const judgeConnected = computed(() => !!(judgeCfg.value.apiUrl && judgeCfg.value.apiKey && judgeCfg.value.model))

// 配置变化 → 自动保存到 localStorage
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
  return (d && d.defaultPrompt) || ''
}
function getDebaterParams(side, role) {
  const cfg = side === 'affirmative' ? affirmativeCfg.value : negativeCfg.value
  const d = (cfg.debaters||[]).find(x => x.role === role)
  return {
    temperature: d?.temperature ?? 0.7,
    top_p: d?.topP ?? 0.9,
    frequency_penalty: d?.frequencyPenalty ?? 0,
    presence_penalty: d?.presencePenalty ?? 0,
  }
}
function getSideCfg(side) { return side === 'affirmative' ? affirmativeCfg.value : negativeCfg.value }
function sideName(s) { return s === 'affirmative' ? '正方' : '反方' }

// ========= 阶段指令 =========
const PHASE_MSG = {
  speech_affirmative: '现在是【陈词阶段】。请进行立论/立证陈词，阐述你的核心观点和论据。',
  speech_negative: '现在是【陈词阶段】。请进行立论/立证陈词，阐述你的核心观点和论据。',
  question_affirmative: '现在是【攻辩阶段-质询】。请向对方辩手提出犀利质询问题，设计封闭式问题迫使对方暴露论证弱点。注意：你只能提问，每次只限一个问题，不要陈述观点。',
  question_negative: '现在是【攻辩阶段-质询】。请向对方辩手提出犀利质询问题，设计封闭式问题迫使对方暴露论证弱点。注意：你只能提问，每次只限一个问题，不要陈述观点。',
  answer: '现在是【攻辩阶段-回答】。请回答对方三辩的质询问题。注意：你必须正面回答，不得回避，也不得反问。回答应简洁明了。',
  summary_affirmative: '现在是【攻辩小结】。作为正方一辩，请对刚才的攻辩进行总结：指出对方回答中的矛盾、回避和逻辑漏洞，巩固我方立场。注意：要针对攻辩阶段的实际情况进行小结，不得脱离比赛实际状况背诵提前准备的稿件。',
  summary_negative: '现在是【攻辩小结】。作为反方一辩，请对刚才的攻辩进行总结：指出对方回答中的矛盾、回避和逻辑漏洞，巩固我方立场。注意：要针对攻辩阶段的实际情况进行小结，不得脱离比赛实际状况背诵提前准备的稿件。',
  free_affirmative: '现在是【自由辩论】阶段。请针对对方最新发言进行快速反驳并推进己方论点。反应敏捷、言辞简洁有力。注意：发言必须在两队之间交替进行，不得连续发言。',
  free_negative: '现在是【自由辩论】阶段。请针对对方最新发言进行快速反驳并推进己方论点。反应敏捷、言辞简洁有力。注意：发言必须在两队之间交替进行，不得连续发言。',
  closing_affirmative: '现在是【总结陈词】。作为正方四辩，请进行全场总结：梳理核心论点、回应反方主要攻击、指出反方论证的根本缺陷、升华主题，给出最有说服力的收官发言。注意：应针对辩论整体态势进行总结，脱离实际背诵稿件将被扣分。',
  closing_negative: '现在是【总结陈词】。作为反方四辩，请进行全场总结：梳理核心论点、回应正方主要攻击、指出正方论证的根本缺陷、升华主题，给出最有说服力的收官发言。注意：应针对辩论整体态势进行总结，脱离实际背诵稿件将被扣分。',
  audience_affirmative: '现在是【观众提问】环节。有观众向你方提问，请认真听取问题并作出回答。回答应简洁、真诚，正面回应观众的关切。',
  audience_negative: '现在是【观众提问】环节。有观众向你方提问，请认真听取问题并作出回答。回答应简洁、真诚，正面回应观众的关切。',
}

// ========= 辩论流程 =========
async function startDebate() {
  if (!canStart.value || debating.value) return
  debating.value = true; phases.value = []
  streamThinking.value = ''; streamContent.value = ''

  try {
    // 1. 主席开场
    if (!debating.value) return
    addHostMsg('主席开场', '各位评委、各位辩手、各位观众，欢迎来到赛博斗蛐蛐辩论赛！\n\n本次辩论的辩题是：【' + topic.value + '】。\n\n正方持支持立场，反方持反对立场。\n\n比赛流程如下：陈词阶段 → 攻辩阶段 → 自由辩论 → 总结陈词 → 观众提问 → 评判环节。\n\n现在，辩论正式开始！首先进入【陈词阶段】，有请正方一辩进行开篇立论，时间3分钟。')

    // 2. 陈词阶段
    if (!debating.value) return
    await runPhase('陈词阶段', [
      { side:'affirmative', role:'一辩', ptype:'speech' },
      { side:'negative', role:'一辩', ptype:'speech' },
      { side:'affirmative', role:'二辩', ptype:'speech' },
      { side:'negative', role:'二辩', ptype:'speech' },
    ])

    // 3. 攻辩阶段（盘问阶段）
    if (!debating.value) return
    await runCrossExam()

    // 4. 自由辩论
    if (!debating.value) return
    await runFreeDebate()

    // 5. 总结陈词（反方先）
    if (!debating.value) return
    await runPhase('总结陈词', [
      { side:'negative', role:'四辩', ptype:'closing' },
      { side:'affirmative', role:'四辩', ptype:'closing' },
    ])

    // 6. 观众提问
    if (!debating.value) return
    await runAudienceQA()

    // 7. 评判环节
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

  // 正方三辩提问 → 反方任意选手回答（默认二辩）
  if (!debating.value) return
  const q1 = await runQuestion('affirmative', '三辩', 'negative', '二辩')

  // 反方三辩提问 → 正方任意选手回答（默认二辩）
  if (!debating.value) return
  const q2 = await runQuestion('negative', '三辩', 'affirmative', '二辩')

  // 正方一辩攻辩小结
  if (!debating.value) return
  await runSpeaker('affirmative', '一辩', 'summary')

  // 反方一辩攻辩小结
  if (!debating.value) return
  await runSpeaker('negative', '一辩', 'summary')
}

async function runQuestion(askerSide, askerRole, answerSide, answerRole) {
  await runSpeaker(askerSide, askerRole, 'question')

  const lastMsg = getLastMessage()
  const questionText = lastMsg ? lastMsg.content : ''

  await runSpeaker(answerSide, answerRole, 'answer', questionText)
}

async function runFreeDebate() {
  currentPhaseName.value = '自由辩论'
  addHostMsg('自由辩论开始', '自由辩论现在开始。由正方首先发言，然后反方发言，正反方轮流发言。每位辩手发言应简洁有力，积极交锋。')
  for (let i = 0; i < freeRounds.value; i++) {
    if (!debating.value) break
    await runSpeaker('affirmative', '三辩', 'free')
    if (!debating.value) break
    await runSpeaker('negative', '三辩', 'free')
  }
}

async function runAudienceQA() {
  currentPhaseName.value = '观众提问'

  // 观众向正方提问
  if (!debating.value) return
  addHostMsg('观众向正方提问', '一位观众向正方提问：' + getAudienceQuestion('affirmative'))
  await runSpeaker('affirmative', '二辩', 'audience')

  // 观众向反方提问
  if (!debating.value) return
  addHostMsg('观众向反方提问', '一位观众向反方提问：' + getAudienceQuestion('negative'))
  await runSpeaker('negative', '二辩', 'audience')
}

function getAudienceQuestion(side) {
  const questions = {
    affirmative: [
      '正方在论证中提到了若干案例，请问这些案例是否具有普遍代表性？能否举出反例来说明你们立场的局限性？',
      '正方强调的核心论点似乎过于依赖理想化假设，在现实操作层面，你们认为最大的实施障碍是什么？',
      '如果对方的某个关键论据被证明不成立，正方整个论证框架中哪一部分会受到最大冲击？',
    ],
    negative: [
      '反方在反驳中多次质疑正方的逻辑链条，但反方自己是否有一个完整的替代方案？请简要说明。',
      '反方似乎主要采取了防守反击的策略，请问反方的正面立论是什么？你们的核心主张能否经得起同样的严格检验？',
      '反方在自由辩论中回避了正方的一个关键问题，现在请正面回答：如果反方立场成立，会产生哪些你们不愿看到的负面影响？',
    ],
  }
  const pool = questions[side] || questions.affirmative
  return pool[Math.floor(Math.random() * pool.length)]
}

async function runJudge() {
  currentPhaseName.value = '评判环节'
  const cfg = judgeCfg.value
  currentSide.value = 'judge'; currentRoleLabel.value = '裁判'
  currentModel.value = cfg.model
  streamThinking.value = ''; streamContent.value = ''

  let transcript = '辩题：' + topic.value + '\n\n'
  for (const p of phases.value) {
    transcript += '=== ' + p.name + ' ===\n'
    for (const m of p.messages) {
      transcript += '【' + m.roleLabel + '】\n' + m.content + '\n\n'
    }
  }

  const sp = cfg.systemPrompt || `你是正式辩论赛的裁判团代表。请严格按照以下标准进行评判：

## 团体得分评判标准（满分100分）

### 1. 审题（20分）
对所持立场能否从逻辑、理论、事实等多层次、多角度理解，论据是否充足，推理关系是否明晰，对对方的难点是否有较好的处理方法。

### 2. 论证（25分）
论证是否有说服力，论据是否充足，推理过程是否合乎逻辑，事实引用是否恰当。

### 3. 辩驳（25分）
提问是否抓住对方的要害，问题是否明了。是否正面回答对方问题，是否给人有理有据的感觉。不回答或不正面回答问题应适当扣分。

### 4. 配合（20分）
是否有团队精神，能否相互支持，论辩衔接是否流畅，自由辩论时发言是否错落有致，回答是否形成一个有机整体。

### 5. 辩风（10分）
语言流畅、用词得当、语调抑扬顿挫、语速适中；尊重对方辩手，尊重评委，尊重观众；表演得体、落落大方，有幽默感。

## 个人得分评判标准（满分100分）

### 1. 辩论技巧（40分）
辩手是否语言流畅、立意明确、能否从多角度、多层次分析、理解、认识辩题，叙述是否有层次性、条理性，论证是否有说服力。

### 2. 内容资料（20分）
论证是否充分、合理、恰当有力，引述资料是否详实。

### 3. 表情风度（20分）
辩手表情、手势是否恰当、自然、大方，不强词夺理，尊重对方，尊重评委和观众，富有幽默感。

### 4. 自由辩论（20分）
是否始终坚持自己的立场，主动、准确、机智地反驳对方的观点，思路清晰，立场坚定、逻辑正确、应对灵活。

## 评判格式要求
请按以下格式给出评判：
1. 【正方团体得分】X分（列出各项得分及理由）
2. 【反方团体得分】X分（列出各项得分及理由）
3. 【双方辩手个人点评】逐一点评每位辩手的表现
4. 【最佳辩手】推荐一名表现最优的辩手并说明理由
5. 【最终判决】明确宣布获胜方（正方或反方）`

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
      { apiUrl:scfg.apiUrl, apiKey:scfg.apiKey, model, ...getDebaterParams(side, role) }, messages, abortController.signal
    )) {
      if (chunk.type === 'thinking') { tBuf.push(chunk.text); streamThinking.value = tBuf.join('') }
      else if (chunk.type === 'content') { cBuf.push(chunk.text); streamContent.value = cBuf.join(''); await nextTick() }
      else if (chunk.type === 'error') { saveMsg(side, cBuf.join(''), tBuf.join(''), chunk.text, roleLabel, model); return }
      else if (chunk.type === 'done') break
    }
  } catch (e) {
    saveMsg(side, cBuf.join(''), tBuf.join(''), e.message, roleLabel, model); return
  }

  fallbackThinkingToContent(tBuf, cBuf)
  saveMsg(side, cBuf.join(''), tBuf.join(''), null, roleLabel, model)
}

function fallbackThinkingToContent(tBuf, cBuf) {
  if (tBuf.length > 0 && cBuf.join('').trim() === '') {
    cBuf.push(tBuf.join(''))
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
