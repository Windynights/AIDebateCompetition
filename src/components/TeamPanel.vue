<template>
  <div class="team-config" :class="side">
    <!-- API 连接卡片 -->
    <div class="config-card">
      <div class="api-row">
        <div class="api-field">
          <label>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
            API 地址
          </label>
          <input class="mui-input" v-model="cfg.apiUrl" type="text" placeholder="https://api.openai.com/v1" />
        </div>
        <div class="api-field">
          <label>
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            API Key
          </label>
          <input class="mui-input" v-model="cfg.apiKey" type="password" placeholder="sk-..." />
        </div>
        <div class="api-action">
          <button class="btn-fetch" :disabled="fetching" @click="fetchModelList">
            <svg v-if="!fetching" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
            <span v-if="fetching" class="spinner"></span>
            {{ fetching ? '获取中...' : '获取模型' }}
          </button>
        </div>
      </div>
      <p v-if="fetchErr" class="error-msg">{{ fetchErr }}</p>
    </div>

    <!-- 辩手网格 2×2 -->
    <div class="debater-grid">
      <div class="debater-card" v-for="d in debaters" :key="d.role">
        <div class="debater-head">
          <span class="debater-num">{{ d.role }}</span>
          <span class="debater-desc">{{ d.desc }}</span>
        </div>
        <div class="debater-body">
          <div class="field">
            <select v-if="cfg.modelList.length > 0" class="mui-select" v-model="d.model">
              <option value="">-- 请选择模型 --</option>
              <option v-for="m in cfg.modelList" :key="m.id" :value="m.id">{{ m.id }}</option>
            </select>
            <input v-else class="mui-input" v-model="d.model" type="text" placeholder="模型 ID" />
          </div>
          <div class="param-section">
            <div class="param-section-title">高级参数</div>
            <div class="param-grid">
              <div class="param-item">
                <div class="param-label">
                  <span>Temperature</span>
                  <span class="param-val">{{ d.temperature.toFixed(1) }}</span>
                </div>
                <input type="range" min="0" max="2" step="0.1" v-model.number="d.temperature" />
                <div class="param-hint">随机性 · 越高越有创意</div>
              </div>
              <div class="param-item">
                <div class="param-label">
                  <span>Top P</span>
                  <span class="param-val">{{ d.topP.toFixed(2) }}</span>
                </div>
                <input type="range" min="0" max="1" step="0.05" v-model.number="d.topP" />
                <div class="param-hint">核采样 · 词汇多样性</div>
              </div>
              <div class="param-item">
                <div class="param-label">
                  <span>Freq Penalty</span>
                  <span class="param-val">{{ d.frequencyPenalty.toFixed(1) }}</span>
                </div>
                <input type="range" min="0" max="2" step="0.1" v-model.number="d.frequencyPenalty" />
                <div class="param-hint">频率惩罚 · 减少重复</div>
              </div>
              <div class="param-item">
                <div class="param-label">
                  <span>Pres Penalty</span>
                  <span class="param-val">{{ d.presencePenalty.toFixed(1) }}</span>
                </div>
                <input type="range" min="0" max="2" step="0.1" v-model.number="d.presencePenalty" />
                <div class="param-hint">存在惩罚 · 鼓励新话题</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 保存按钮 -->
    <div class="save-row">
      <button class="btn-save" :class="side" @click="saveConfig">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        保存配置
      </button>
    </div>
  </div>
</template>

<script setup>
import { reactive, computed, watch, ref } from 'vue'
import { useStreamChat } from '../composables/useStreamChat.js'

const props = defineProps({ side: String, modelValue: Object })
const emit = defineEmits(['update:modelValue', 'saved'])

const { fetchModels: doFetchModels } = useStreamChat()

const sideShort = computed(() => props.side === 'affirmative' ? '正方' : '反方')

const ROLE_DEFS = {
  affirmative: [
    { role: '一辩', desc: '立论·攻辩小结', defaultPrompt: '你是正方一辩。两大任务：①开篇立论——清晰阐述正方核心观点和论证框架，逻辑严密、论据充分、条理清晰，为团队奠定辩论基础。②攻辩小结——攻辩阶段结束后，针对攻辩实际情况进行总结，指出对方回答中的矛盾和漏洞。注意：小结必须针对实际攻辩内容，不得背诵提前准备的稿件。' },
    { role: '二辩', desc: '立证·观众问答', defaultPrompt: '你是正方二辩。两大任务：①立证陈词——在一辩基础上进一步深化论证，补充新论据，加强正方立场的说服力，注意承接一辩框架，不要重复已有内容。②观众提问——回答观众就辩题提出的问题，应正面回应、简洁真诚。' },
    { role: '三辩', desc: '质询·自由辩论', defaultPrompt: '你是正方三辩。两大任务：①攻辩质询——向反方提出犀利质询，设计封闭式问题迫使对方暴露论证弱点。每次只限一个问题，提问应简洁明了。②自由辩论——针对对方最新发言快速反驳并推进己方论点，反应敏捷、言辞有力。' },
    { role: '四辩', desc: '总结陈词', defaultPrompt: '你是正方四辩。任务：全场总结陈词。梳理核心论点、回应反方主要攻击、指出反方论证根本缺陷、升华主题，给出最有说服力的收官发言。注意：应针对辩论整体态势进行总结，脱离实际背诵稿件将被扣分。' },
  ],
  negative: [
    { role: '一辩', desc: '立论·攻辩小结', defaultPrompt: '你是反方一辩。两大任务：①开篇立论——清晰阐述反方核心观点，对正方立场提出根本性质疑，逻辑严密、论据充分、条理清晰。②攻辩小结——攻辩阶段结束后，针对攻辩实际情况进行总结，指出对方回答中的矛盾和漏洞。注意：小结必须针对实际攻辩内容，不得背诵提前准备的稿件。' },
    { role: '二辩', desc: '立证·观众问答', defaultPrompt: '你是反方二辩。两大任务：①立证陈词——在一辩基础上进一步深化论证，补充新论据，加强反方立场的说服力，注意承接一辩框架。②观众提问——回答观众就辩题提出的问题，应正面回应、简洁真诚。' },
    { role: '三辩', desc: '质询·自由辩论', defaultPrompt: '你是反方三辩。两大任务：①攻辩质询——向正方提出犀利质询，设计封闭式问题迫使对方暴露论证弱点。每次只限一个问题，提问应简洁明了。②自由辩论——针对对方最新发言快速反驳并推进己方论点，反应敏捷、言辞有力。' },
    { role: '四辩', desc: '总结陈词', defaultPrompt: '你是反方四辩。任务：全场总结陈词。梳理核心论点、回应正方主要攻击、指出正方论证根本缺陷、升华主题，给出最有说服力的收官发言。注意：应针对辩论整体态势进行总结，脱离实际背诵稿件将被扣分。' },
  ],
}

const defs = ROLE_DEFS[props.side] || ROLE_DEFS.affirmative

const cfg = reactive({ apiUrl: '', apiKey: '', modelList: [] })
const debaters = reactive(defs.map(d => ({
  role: d.role, desc: d.desc,
  model: '', defaultPrompt: d.defaultPrompt,
  temperature: 0.7, topP: 0.9, frequencyPenalty: 0, presencePenalty: 0,
})))

const fetching = ref(false)
const fetchErr = ref('')

watch(() => props.modelValue, (nv) => {
  if (!nv) return
  cfg.apiUrl = nv.apiUrl || ''
  cfg.apiKey = nv.apiKey || ''
  cfg.modelList = nv.modelList || []
  if (nv.debaters) {
    nv.debaters.forEach((nd, i) => {
      if (debaters[i]) {
        debaters[i].model = nd.model || ''
        debaters[i].temperature = nd.temperature ?? 0.7
        debaters[i].topP = nd.topP ?? 0.9
        debaters[i].frequencyPenalty = nd.frequencyPenalty ?? 0
        debaters[i].presencePenalty = nd.presencePenalty ?? 0
      }
    })
  }
}, { immediate: true, deep: true })

function emitCfg() {
  emit('update:modelValue', {
    apiUrl: cfg.apiUrl, apiKey: cfg.apiKey, modelList: cfg.modelList,
    debaters: debaters.map(d => ({ role: d.role, model: d.model, temperature: d.temperature, topP: d.topP, frequencyPenalty: d.frequencyPenalty, presencePenalty: d.presencePenalty })),
  })
}

function saveConfig() {
  fetchErr.value = ''
  emitCfg()
  emit('saved')
}

async function fetchModelList() {
  if (!cfg.apiUrl || !cfg.apiKey) { fetchErr.value = '请先填写 API 地址和 Key'; return }
  fetching.value = true; fetchErr.value = ''
  try {
    const models = await doFetchModels(cfg.apiUrl, cfg.apiKey)
    cfg.modelList = models
  } catch (e) { fetchErr.value = e.message }
  finally { fetching.value = false }
}
</script>
