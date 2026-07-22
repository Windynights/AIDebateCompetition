<template>
  <div class="team-panel" :class="side">
    <div class="panel-header">
      <span class="side-badge">{{ sideLabel }}</span>
      <span v-if="connected" class="status-dot ok">&#9679;</span>
      <span v-else class="status-dot">&#9675;</span>
    </div>

    <div class="field">
      <label>API 地址</label>
      <input v-model="cfg.apiUrl" type="text" placeholder="https://api.openai.com/v1" @blur="emitCfg" />
    </div>
    <div class="field">
      <label>API Key</label>
      <input v-model="cfg.apiKey" type="password" placeholder="sk-..." @blur="emitCfg" />
    </div>
    <div class="field">
      <button class="btn btn-fetch" :disabled="fetching" @click="fetchModelList">
        <span v-if="fetching" class="spinner"></span>
        {{ fetching ? '获取中...' : '获取模型列表' }}
      </button>
      <p v-if="fetchErr" class="error-msg">{{ fetchErr }}</p>
    </div>

    <div class="debaters-section">
      <div class="debater-card" v-for="d in debaters" :key="d.role">
        <div class="debater-role">{{ sideShort }}{{ d.role }} <span class="role-desc">{{ d.desc }}</span></div>
        <div class="field">
          <label>模型</label>
          <select v-if="cfg.modelList.length > 0" v-model="d.model" @change="emitCfg">
            <option value="">继承团队模型</option>
            <option v-for="m in cfg.modelList" :key="m.id" :value="m.id">{{ m.id }}</option>
          </select>
          <input v-else v-model="d.model" type="text" placeholder="模型ID（可选）" @blur="emitCfg" />
        </div>
        <details>
          <summary>自定义提示词</summary>
          <textarea v-model="d.systemPrompt" rows="2" @blur="emitCfg" :placeholder="d.defaultPrompt"></textarea>
        </details>
      </div>
    </div>
  </div>
</template>

<script setup>
import { reactive, computed, watch, ref } from 'vue'
import { useStreamChat } from '../composables/useStreamChat.js'

const props = defineProps({ side: String, modelValue: Object })
const emit = defineEmits(['update:modelValue', 'connected'])

const { fetchModels: doFetchModels } = useStreamChat()

const sideLabel = computed(() => props.side === 'affirmative' ? '正方 团队' : '反方 团队')
const sideShort = computed(() => props.side === 'affirmative' ? '正方' : '反方')

const ROLE_DEFS = {
  affirmative: [
    { role: '一辩', desc: '陈词·立论', defaultPrompt: '你是正方一辩。任务：开篇立论，清晰阐述正方核心观点和论证框架。要求逻辑严密、论据充分、条理清晰，为团队奠定辩论基础。' },
    { role: '二辩', desc: '陈词·立证', defaultPrompt: '你是正方二辩。任务：在一辩基础上进一步深化论证，补充新论据，加强正方立场的说服力。注意承接一辩框架，不要重复已有内容。' },
    { role: '三辩', desc: '攻辩·质询', defaultPrompt: '你是正方三辩。任务：攻辩阶段向反方提出犀利质询，设计封闭式问题迫使对方暴露论证弱点；质询结束后进行攻辩小结，总结对方回答中的矛盾和漏洞。' },
    { role: '四辩', desc: '总结陈词', defaultPrompt: '你是正方四辩。任务：全场总结陈词。梳理核心论点、回应反方主要攻击、指出反方论证的根本缺陷、升华主题，给出最有说服力的收官发言。' },
  ],
  negative: [
    { role: '一辩', desc: '陈词·立论', defaultPrompt: '你是反方一辩。任务：开篇立论，清晰阐述反方核心观点，对正方立场提出根本性质疑。要求逻辑严密、论据充分、条理清晰。' },
    { role: '二辩', desc: '陈词·立证', defaultPrompt: '你是反方二辩。任务：在一辩基础上进一步深化论证，补充新论据，加强反方立场的说服力。注意承接一辩框架。' },
    { role: '三辩', desc: '攻辩·质询', defaultPrompt: '你是反方三辩。任务：攻辩阶段向正方提出犀利质询，设计封闭式问题迫使对方暴露论证弱点；质询结束后进行攻辩小结，总结对方回答中的矛盾和漏洞。' },
    { role: '四辩', desc: '总结陈词', defaultPrompt: '你是反方四辩。任务：全场总结陈词。梳理核心论点、回应正方主要攻击、指出正方论证的根本缺陷、升华主题，给出最有说服力的收官发言。' },
  ],
}

const defs = ROLE_DEFS[props.side] || ROLE_DEFS.affirmative

const cfg = reactive({ apiUrl: '', apiKey: '', modelList: [] })
const debaters = reactive(defs.map(d => ({
  role: d.role, desc: d.desc,
  model: '', systemPrompt: '', defaultPrompt: d.defaultPrompt,
})))

const fetching = ref(false)
const fetchErr = ref('')
const connected = computed(() => !!(cfg.apiUrl && cfg.apiKey))

watch(() => props.modelValue, (nv) => {
  if (!nv) return
  cfg.apiUrl = nv.apiUrl || ''
  cfg.apiKey = nv.apiKey || ''
  cfg.modelList = nv.modelList || []
  if (nv.debaters) {
    nv.debaters.forEach((nd, i) => {
      if (debaters[i]) {
        debaters[i].model = nd.model || ''
        debaters[i].systemPrompt = nd.systemPrompt || ''
      }
    })
  }
}, { immediate: true, deep: true })

function emitCfg() {
  emit('update:modelValue', {
    apiUrl: cfg.apiUrl, apiKey: cfg.apiKey, modelList: cfg.modelList,
    debaters: debaters.map(d => ({ role: d.role, model: d.model, systemPrompt: d.systemPrompt })),
  })
  emit('connected', connected.value)
}

async function fetchModelList() {
  if (!cfg.apiUrl || !cfg.apiKey) { fetchErr.value = '请先填写 API 地址和 Key'; return }
  fetching.value = true; fetchErr.value = ''
  try {
    const models = await doFetchModels(cfg.apiUrl, cfg.apiKey)
    cfg.modelList = models
    emitCfg()
  } catch (e) { fetchErr.value = e.message }
  finally { fetching.value = false }
}
</script>
