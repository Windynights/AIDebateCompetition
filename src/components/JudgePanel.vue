<template>
  <div class="judge-panel">
    <div class="panel-header">
      <span class="judge-badge">&#9878; 裁判</span>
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
    <div class="field" v-if="cfg.modelList.length > 0">
      <label>模型</label>
      <select v-model="cfg.model" @change="emitCfg">
        <option value="">-- 请选择 --</option>
        <option v-for="m in cfg.modelList" :key="m.id" :value="m.id">{{ m.id }}</option>
      </select>
    </div>
    <div class="field" v-else>
      <label>模型 ID</label>
      <input v-model="cfg.model" type="text" placeholder="gpt-4o / claude-3-opus..." @blur="emitCfg" />
    </div>
    <details class="field">
      <summary>自定义评判标准</summary>
      <textarea v-model="cfg.systemPrompt" rows="3" @blur="emitCfg" :placeholder="defaultPrompt"></textarea>
    </details>
  </div>
</template>

<script setup>
import { reactive, computed, watch, ref } from 'vue'
import { useStreamChat } from '../composables/useStreamChat.js'

const props = defineProps({ modelValue: Object })
const emit = defineEmits(['update:modelValue', 'connected'])

const { fetchModels: doFetchModels } = useStreamChat()

const defaultPrompt = '你是一场正式辩论赛的裁判。请认真审阅整场辩论的完整记录，从论点质量、逻辑严密性、论据充分性、反驳有效性、语言表达等多个维度进行评判。最后请明确给出胜负判决和详细理由。格式要求：先逐一点评每位辩手的表现，再综合对比双方，最后宣布获胜方。'

const cfg = reactive({
  apiUrl: '', apiKey: '', model: '', modelList: [], systemPrompt: '',
})
const fetching = ref(false)
const fetchErr = ref('')
const connected = computed(() => !!(cfg.apiUrl && cfg.apiKey && cfg.model))

watch(() => props.modelValue, (nv) => {
  if (!nv) return
  cfg.apiUrl = nv.apiUrl || ''
  cfg.apiKey = nv.apiKey || ''
  cfg.model = nv.model || ''
  cfg.modelList = nv.modelList || []
  cfg.systemPrompt = nv.systemPrompt || ''
}, { immediate: true, deep: true })

function emitCfg() {
  emit('update:modelValue', { ...cfg })
  emit('connected', connected.value)
}

async function fetchModelList() {
  if (!cfg.apiUrl || !cfg.apiKey) { fetchErr.value = '请先填写 API 地址和 Key'; return }
  fetching.value = true; fetchErr.value = ''
  try {
    const models = await doFetchModels(cfg.apiUrl, cfg.apiKey)
    cfg.modelList = models
    if (!cfg.model && models.length > 0) cfg.model = models[0].id
    emitCfg()
  } catch (e) {
    fetchErr.value = e.message
  } finally { fetching.value = false }
}
</script>
