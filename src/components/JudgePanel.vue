<template>
  <div class="judge-config">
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

    <!-- 裁判模型 + 高级参数 — 双栏 -->
    <div class="judge-grid">
      <div class="judge-card">
        <div class="judge-card-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
          裁判模型
        </div>
        <div class="field" v-if="cfg.modelList.length > 0">
          <select class="mui-select" v-model="cfg.model">
            <option value="">-- 请选择模型 --</option>
            <option v-for="m in cfg.modelList" :key="m.id" :value="m.id">{{ m.id }}</option>
          </select>
        </div>
        <div class="field" v-else>
          <input class="mui-input" v-model="cfg.model" type="text" placeholder="gpt-4o / claude-opus..." />
        </div>
      </div>

      <div class="judge-card">
        <div class="judge-card-title">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L2 7l10 5 10-5-10-5z"/><path d="M2 17l10 5 10-5"/><path d="M2 12l10 5 10-5"/></svg>
          高级参数
        </div>
        <div class="param-grid">
          <div class="param-item">
            <div class="param-label">
              <span>Temperature</span>
              <span class="param-val">{{ cfg.temperature.toFixed(1) }}</span>
            </div>
            <input type="range" min="0" max="2" step="0.1" v-model.number="cfg.temperature" />
            <div class="param-hint">随机性 · 越高越有创意</div>
          </div>
          <div class="param-item">
            <div class="param-label">
              <span>Top P</span>
              <span class="param-val">{{ cfg.topP.toFixed(2) }}</span>
            </div>
            <input type="range" min="0" max="1" step="0.05" v-model.number="cfg.topP" />
            <div class="param-hint">核采样 · 词汇多样性</div>
          </div>
          <div class="param-item">
            <div class="param-label">
              <span>Freq Penalty</span>
              <span class="param-val">{{ cfg.frequencyPenalty.toFixed(1) }}</span>
            </div>
            <input type="range" min="0" max="2" step="0.1" v-model.number="cfg.frequencyPenalty" />
            <div class="param-hint">频率惩罚 · 减少重复</div>
          </div>
          <div class="param-item">
            <div class="param-label">
              <span>Pres Penalty</span>
              <span class="param-val">{{ cfg.presencePenalty.toFixed(1) }}</span>
            </div>
            <input type="range" min="0" max="2" step="0.1" v-model.number="cfg.presencePenalty" />
            <div class="param-hint">存在惩罚 · 鼓励新话题</div>
          </div>
        </div>
      </div>
    </div>

    <!-- 保存按钮 -->
    <div class="save-row">
      <button class="btn-save judge" @click="saveConfig">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
        保存配置
      </button>
    </div>
  </div>
</template>

<script setup>
import { reactive, watch, ref } from 'vue'
import { useStreamChat } from '../composables/useStreamChat.js'

const props = defineProps({ modelValue: Object })
const emit = defineEmits(['update:modelValue', 'saved'])

const { fetchModels: doFetchModels } = useStreamChat()

const cfg = reactive({
  apiUrl: '', apiKey: '', model: '', modelList: [],
  temperature: 0.7, topP: 0.9, frequencyPenalty: 0, presencePenalty: 0,
})
const fetching = ref(false)
const fetchErr = ref('')

watch(() => props.modelValue, (nv) => {
  if (!nv) return
  cfg.apiUrl = nv.apiUrl || ''
  cfg.apiKey = nv.apiKey || ''
  cfg.model = nv.model || ''
  cfg.modelList = nv.modelList || []
  cfg.temperature = nv.temperature ?? 0.7
  cfg.topP = nv.topP ?? 0.9
  cfg.frequencyPenalty = nv.frequencyPenalty ?? 0
  cfg.presencePenalty = nv.presencePenalty ?? 0
}, { immediate: true, deep: true })

function emitCfg() {
  emit('update:modelValue', { ...cfg })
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
    if (!cfg.model && models.length > 0) cfg.model = models[0].id
  } catch (e) {
    fetchErr.value = e.message
  } finally { fetching.value = false }
}
</script>
