<template>
  <div class="home-container"
       @dragover.prevent="handleGlobalDragOver"
       @dragleave.prevent="handleGlobalDragLeave"
       @dragend.prevent="handleGlobalDragEnd"
       @drop.prevent="handleGlobalDrop">
    <!-- 全屏拖拽覆盖层 -->
    <div
        class="fullscreen-drop-area"
        v-if="isDragging"
        @dragover.prevent
        @dragleave.prevent="checkDragLeave($event)"
        @drop.prevent="handleDrop"
        @dragend.prevent="isDragging = false"
    >
      <div class="fullscreen-drop-content">
        <el-icon class="drop-icon"><FileText /></el-icon>
        <p class="drop-text">请将文件拖放到此处</p>
        <p class="drop-subtext">支持 .doc、.docx 格式</p>
      </div>
    </div>
    <!-- 顶部栏：系统标识 + 模型切换 + 新聊天功能 -->
    <div class="top-area-wrapper">
      <div class="logo-and-model-container">
        <div class="logo-container">
<!--          <img src="@/assets/new_logo.png" alt="平台logo" class="tt-logo" />-->
          <span class="system-name">农民工工资管理风险智能预警平台（V1.0）</span>
        </div>
        <!-- 模型切换下拉框：未悬停仅黑色文字，悬停加深 -->
        <div class="model-select-container">
          <el-select
              v-model="currentModel"
              placeholder="选择模型"
              size="small"
              @change="handleModelChange"
              class="model-select"
              popper-class="model-select-popper"
              :popper-append-to-body="true"
          >
            <el-option
                v-for="option in modelOptions"
                :key="option.value"
                :label="option.label"
                :value="option.value"
                class="model-option-item"
            >
              <span class="option-label">{{ option.label }}</span>
            </el-option>
          </el-select>
        </div>
      </div>
      <!-- 右上角新聊天功能：圆形悬停效果 -->
      <div class="new-chat-container">
        <el-button
            size="large"
            type="text"
            class="new-chat-button"
            @click="handleNewChat"
            :title="'新聊天'"
        >
          <el-icon size="24"><Plus /></el-icon>
        </el-button>
      </div>
    </div>
    <!-- 主体区域：左侧历史（左右折叠） + 右侧主内容 -->
    <div class="page-body">
      <!-- 左侧：历史评估报告 + 底部用户卡片 -->
      <aside class="history-sidebar" :class="{ collapsed: isHistoryCollapsed }">
        <!-- 历史标题 + 右侧折叠箭头 -->
        <div class="history-header" @click="toggleHistory">
          <div class="header-content" v-if="!isHistoryCollapsed">
            <span>历史评估</span>
            <!--            <small class="muted">（本地）</small>-->
          </div>
          <!-- 折叠箭头：展开→右箭头（收缩），折叠→左箭头（展开） -->
          <el-icon class="toggle-icon">
            <ChevronLeft v-if="isHistoryCollapsed" />
            <ChevronRight v-else />
          </el-icon>
        </div>
        <!-- 历史内容：折叠时隐藏 -->
        <div class="history-scroll" v-if="!isHistoryCollapsed">
          <div
              class="history-item"
              v-for="item in historyList"
              :key="item.id"
              @click="openHistory(item)"
              :title="`${item.title} (模型：${item.model}) - ${item.time}`"
          >
            <el-icon class="history-dot"><FileText /></el-icon>
            <div class="history-meta">
              <div class="history-title">{{ item.title }}</div>
              <div class="history-time">{{ item.time }}</div>
            </div>
            <el-button
                type="text"
                class="history-delete-btn"
                @click.stop="deleteHistory(item)"
                :title="'删除：' + item.title"
            >
              <el-icon><Delete /></el-icon>
            </el-button>
          </div>
          <div v-if="historyList.length === 0" class="history-empty">暂无历史评估</div>
        </div>
        <!-- 左侧底部用户卡片 -->
        <div class="user-profile-card" v-if="username">
          <el-icon class="user-icon"><User /></el-icon>
          <span class="user-name">{{ username }}</span>
        </div>
      </aside>
      <!-- 右侧：主内容 -->
      <div class="main-area" :class="{ 'has-content': currentResult }">
        <!-- 结果显示区域 -->
        <div class="result-scroll" v-if="currentResult || isLoading">
          <div class="result-display-area">
            <div class="agent-result" v-if="currentResult">
              <span class="result-label">评估结果：</span>
              <div class="result-content" v-html="currentResult"></div>
            </div>
            <div class="loading-state" v-if="isLoading">
              <el-loading-spinner class="loading-spinner"></el-loading-spinner>
              <p class="loading-text">正在处理请求...请稍候</p>
            </div>
          </div>
        </div>
        <!-- 空状态图标 -->
        <div class="empty-state-container" v-if="!currentResult && !isLoading && fileList.length === 0 && !isDragging">
          <div class="empty-state">
            <el-icon class="empty-icon"><FileText /></el-icon>
          </div>
        </div>
        <!-- 输入区域 -->
        <div class="input-area-container">
          <!-- 提示文本：恢复原始文案 -->
          <p class="prompt-text" v-if="!currentResult && !isLoading && fileList.length === 0 && !isDragging">
            我会帮您全方位剖析隐患与提供建议。
          </p>
          <div class="input-area-wrapper">
            <!-- 输入组：移除输入框，保留文件上传功能 -->
            <div class="input-group">
              <!-- 文件上传按钮（保持原始样式） -->
              <el-upload
                  class="plus-btn"
                  action="#"
                  :file-list="[]"
                  :show-file-list="false"
                  :on-change="handleFileUpload"
                  :auto-upload="false"
              >
                <el-button size="large" type="text">
                  <el-icon size="24"><Plus /></el-icon>
                </el-button>
              </el-upload>
              <!-- 用普通文本元素替代输入框显示提示文字 -->
              <div class="upload-prompt" v-if="!fileList.length">
                请上传文件...
              </div>
              <!-- 有文件时显示文件信息（替代输入框），无文件时隐藏 -->
              <div class="file-container" v-if="fileList.length > 0">
                <div
                    class="file-item"
                    v-for="file in fileList"
                    :key="file.uniqueId"
                >
                  <el-icon class="file-icon"><FileText /></el-icon>
                  <span class="file-name">{{ file.name }}</span>
                  <span class="file-size">({{ formatFileSize(file.size) }})</span>
                  <el-button
                      type="text"
                      class="file-remove-btn"
                      @click.stop="handleFileRemove(file)"
                      :title="'移除：' + file.name"
                  >
                    <el-icon class="remove-icon">✕</el-icon>
                  </el-button>
                </div>
              </div>
              <!-- 风险评估按钮：使用ArrowRight箭头图标 -->
              <el-button
                  size="large"
                  type="text"
                  class="plus-btn"
                  @click="handleSendMessage"
                  :loading="isLoading"
                  :disabled="!fileList.length"
                  :title="'风险评估'"
              >
                <el-icon size="24" style="width: 24px; height: 24px;"><ArrowRight /></el-icon>
              </el-button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>
<script>
import { ref, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessageBox, ElMessage, ElIcon, ElLoadingSpinner, ElSelect, ElOption, ElButton } from 'element-plus'
import request from '@/utils/request'
// 仅保留必要图标，无模型相关额外图标
import { ArrowRight, Plus, FileText, Delete, ChevronLeft, ChevronRight, User } from '@element-plus/icons-vue'
import MarkdownIt from 'markdown-it'
import DOMPurify from 'dompurify'
// Markdown 渲染器（防XSS + 格式美化）
const md = new MarkdownIt({ html: false, linkify: true, breaks: true })
function renderMarkdown(raw) {
  try {
    const html = md.render(raw ?? '')
    return DOMPurify.sanitize(html)
  } catch (e) {
    return DOMPurify.sanitize(String(raw ?? '').replace(/\n/g, '<br/>'))
  }
}
// 提取后端回答文本（兼容单条/多条JSON及纯文本）
function extractDisplayText(raw) {
  if (!raw) return ''
  let out = ''
  // 尝试解析单条JSON
  try {
    const j = JSON.parse(raw)
    if (j && j.msg_type === 'answer' && typeof j.content === 'string') {
      return j.content
    }
  } catch (e) {
    /* ignore */
  }
  // 尝试解析多条JSON（流式返回）
  try {
    const lines = String(raw).split(/\r?\n/)
    for (const line of lines) {
      const s = line.trim()
      if (!s) continue
      const j = JSON.parse(s)
      if (j && j.msg_type === 'answer' && typeof j.content === 'string') {
        out += j.content
      }
    }
    if (out) return out
  } catch (e) {
    /* ignore */
  }
  // 兜底返回原始文本
  return String(raw)
}
// 文件大小格式化（B→KB→MB）
function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + ' B'
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB'
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB'
}
export default {
  name: 'HomePage',
  // 仅注册必要组件，无额外图标
  components: {
    ArrowRight,
    Plus,
    FileText,
    Delete,
    ChevronLeft,
    ChevronRight,
    User,
    ElIcon,
    ElLoadingSpinner,
    ElSelect,
    ElOption,
    ElButton
  },
  setup() {
    const router = useRouter()
    // 响应式变量（无任何模型额外配置）
    const username = ref('')
    const fileList = ref([])
    const isLoading = ref(false)
    const pendingFileName = ref('')
    const pendingFileText = ref('')
    const currentResult = ref('')
    const isDragging = ref(false) // 拖拽状态
    // 历史评估 & 当前报告标题
    const historyList = ref([])
    const currentReportTitle = ref('')
    // 历史评估左右折叠状态：false=展开，true=折叠
    const isHistoryCollapsed = ref(false)
    // 模型切换基础配置（仅label和value，无其他字段）
    const modelOptions = ref([
      { label: 'deepseek ai+', value: 'deepseekAiPlus' },
      { label: '豆包15.0pro', value: 'doubao15Pro' },
      { label: 'GPT-5 Thinking', value: 'GPT-5 Thinking' },
      { label: 'Gemini-2.5-pro', value: 'Gemini-2.5-pro0' }
    ])
    const currentModel = ref(modelOptions.value[0].value) // 默认选中第一个模型

    const getHistoryKey = () => `reportHistory:${username.value || 'default'}`
    // 页面挂载：获取用户信息 + 恢复历史
    onMounted(() => {
      const userInfo = JSON.parse(localStorage.getItem('userInfo') || '{}')
      username.value = userInfo.username || '用户'
      // 读取本地历史（兼容旧数据，补全模型字段）
      const saved = localStorage.getItem(getHistoryKey())
      if (saved) {
        try {
          historyList.value = JSON.parse(saved).map(item => ({
            ...item,
            model: item.model || '默认模型' // 旧历史默认显示“默认模型”
          })) || []
        } catch (e) {
          historyList.value = []
        }
      }
    })
    // 退出登录函数
    const handleLogout = () => {
      ElMessageBox.confirm(
          '确定要退出登录吗?',
          '提示',
          { confirmButtonText: '确定', cancelButtonText: '取消', type: 'warning' }
      ).then(() => {
        localStorage.removeItem('token')
        localStorage.removeItem('userInfo')
        router.push('/login')
      }).catch(() => { return })
    }
    // 新聊天功能
    const handleNewChat = () => {
      // 如果有当前内容，先归档
      if (currentResult.value) {
        archiveCurrentIfAny()
      }
      // 重置聊天状态
      currentResult.value = ''
      fileList.value = []
      pendingFileName.value = ''
      pendingFileText.value = ''
      currentReportTitle.value = ''
      ElMessage.info('已开始新聊天')
    }
    // 本地持久化历史
    function saveHistory() {
      try {
        localStorage.setItem(getHistoryKey(), JSON.stringify(historyList.value))
      } catch (e) {
        return
      }
    }
    // 归档当前报告（含模型信息）
    function archiveCurrentIfAny() {
      const html = (currentResult.value || '').trim()
      if (!html) return
      if (historyList.value.length > 0 && historyList.value[0]?.html === html) return
      // 获取当前模型的显示名称
      const currentModelLabel = modelOptions.value.find(
          opt => opt.value === currentModel.value
      ).label
      const item = {
        id: Date.now(),
        title: currentReportTitle.value || `评估报告 ${new Date().toLocaleString()}`,
        time: new Date().toLocaleString(),
        html,
        model: currentModelLabel // 存入历史的模型名称
      }
      historyList.value.unshift(item)
      saveHistory()
    }
    // 上传新文件前归档并清空
    function archiveAndClearOnUpload() {
      const html = (currentResult.value || '').trim()
      if (!html) return
      archiveCurrentIfAny()
      currentResult.value = ''
      currentReportTitle.value = ''
    }
    // 打开历史报告
    function openHistory(item) {
      isLoading.value = false
      currentResult.value = item.html
      currentReportTitle.value = item.title
    }
    // 删除单条历史
    function deleteHistory(item) {
      ElMessageBox.confirm(
          `确定删除这条历史评估吗？`,
          '提示',
          { confirmButtonText: '删除', cancelButtonText: '取消', type: 'warning' }
      ).then(() => {
        const idx = historyList.value.findIndex(h => h.id === item.id)
        if (idx !== -1) historyList.value.splice(idx, 1)
        saveHistory()
        const html = (currentResult.value || '').trim()
        if (html && item.html === html) {
          currentResult.value = ''
          currentReportTitle.value = ''
        }
        ElMessage.success('已删除')
      }).catch(() => { return })
    }
    // 文件上传（仅更新自定义fileList）
    const handleFileUpload = async (uploadFile) => {
      archiveAndClearOnUpload()
      const realFile = uploadFile?.raw
      if (!realFile) return
      // 格式校验
      const allowedExts = ['doc', 'docx', 'pdf']
      const fileExt = (realFile.name.split('.').pop() || '').toLowerCase()
      if (!allowedExts.includes(fileExt)) {
        ElMessage.warning('仅支持 .doc、.docx、.pdf 格式的文件')
        return
      }
      // 生成唯一标识，更新自定义文件列表（限制单文件）
      const fileWithId = {
        ...uploadFile,
        uniqueId: Date.now() + '-' + realFile.name
      }
      fileList.value = [fileWithId]
      // 解析文件内容
      const formData = new FormData()
      formData.append('file', realFile)
      isLoading.value = true
      try {
        const res = await request({
          url: '/api/chat/extract',
          method: 'post',
          data: formData,
          headers: { 'Content-Type': 'multipart/form-data' }
        })
        const extractedText = (res?.data?.text || '').trim()
        if (!extractedText) {
          ElMessage.warning('未能从文件中解析出有效文本')
          fileList.value = []
          return
        }
        pendingFileName.value = res?.data?.filename || realFile.name
        pendingFileText.value = extractedText
        ElMessage.success(`已读取文件：${pendingFileName.value}（共 ${extractedText.length} 字）`)
      } catch (err) {
        ElMessage.error('文件解析失败：' + (err?.message || '未知错误'))
        fileList.value = []
      } finally {
        isLoading.value = false
      }
    }
    // 全局拖拽事件处理
    const handleGlobalDragOver = (e) => {
      // 检查拖拽的是否是文件
      const items = e.dataTransfer.items;
      if (items && items.length) {
        for (let i = 0; i < items.length; i++) {
          if (items[i].kind === 'file') {
            isDragging.value = true;
            break;
          }
        }
      }
    }
    const handleGlobalDragLeave = (e) => {
      // 检查鼠标是否真的离开页面
      if (e.clientX <= 0 || e.clientY <= 0 ||
          e.clientX >= window.innerWidth || e.clientY >= window.innerHeight) {
        isDragging.value = false;
      }
    }
    const handleGlobalDragEnd = () => {
      isDragging.value = false;
    }
    const handleGlobalDrop = () => {
      isDragging.value = false;
    }
    // 检查拖拽是否离开上传区域
    const checkDragLeave = (e) => {
      const rect = e.currentTarget.getBoundingClientRect();
      if (e.clientX < rect.left || e.clientX > rect.right ||
          e.clientY < rect.top || e.clientY > rect.bottom) {
        isDragging.value = false;
      }
    }
    // 处理拖拽上传
    const handleDrop = async (e) => {
      isDragging.value = false
      const files = e.dataTransfer.files
      if (files.length) {
        // 创建一个模拟的uploadFile对象，适配现有的handleFileUpload方法
        const uploadFile = {
          raw: files[0],
          name: files[0].name,
          size: files[0].size,
          type: files[0].type
        }
        await handleFileUpload(uploadFile)
      }
    }
    // 删除文件（更新自定义fileList）
    const handleFileRemove = (file) => {
      fileList.value = fileList.value.filter(item => item.uniqueId !== file.uniqueId)
      pendingFileName.value = ''
      pendingFileText.value = ''
      ElMessage.info(`已移除文件：${file.name}`)
    }
    // 打字机效果渲染结果
    const typeWriter = (fullText, index = 0) => {
      if (index < fullText.length) {
        currentResult.value = renderMarkdown(fullText.slice(0, index + 1))
        setTimeout(() => typeWriter(fullText, index + 1), 30)
      }
    }
    // 构建提问内容（仅使用文件文本）
    function buildQuestion() {
      const fileText = pendingFileText.value.trim()
      if (fileText) return `请基于以下文件内容解析：\n${fileText}`
      return ''
    }
    // 发送风险评估请求
    const handleSendMessage = async () => {
      if (isLoading.value) return
      archiveCurrentIfAny()
      const finalQuestion = buildQuestion()
      if (!finalQuestion) {
        ElMessage.warning('请先上传文件～')
        return
      }
      isLoading.value = true
      currentResult.value = ''
      try {
        const response = await request({
          url: '/api/chat/text',
          method: 'post',
          data: { question: finalQuestion, user_id: username.value }
        })
        const agentAnswer = extractDisplayText(response.data.answer)
        // 用当前文件名（如有）作为新报告标题
        const usedFileName = (pendingFileName.value || '').trim()
        currentReportTitle.value = usedFileName ? `${usedFileName}｜评估报告` : `评估报告 ${new Date().toLocaleString()}`
        typeWriter(agentAnswer)
        // 清空文件缓存
        pendingFileName.value = ''
        pendingFileText.value = ''
        fileList.value = []
      } catch (error) {
        ElMessage.error('发送失败：' + (error.message || '未知错误'))
        currentResult.value = ''
      } finally {
        isLoading.value = false
      }
    }
    // 模型切换事件（前端提示）
    const handleModelChange = () => {
      const currentModelLabel = modelOptions.value.find(
          opt => opt.value === currentModel.value
      ).label
      ElMessage.success(`已成功切换至「${currentModelLabel}」模型`)
    }
    // 切换历史评估左右折叠状态
    const toggleHistory = () => {
      isHistoryCollapsed.value = !isHistoryCollapsed.value
    }
    return {
      username,
      fileList,
      isLoading,
      currentResult,
      historyList,
      isHistoryCollapsed,
      toggleHistory,
      openHistory,
      deleteHistory,
      handleLogout,
      handleFileUpload,
      handleFileRemove,
      handleSendMessage,
      formatFileSize,
      modelOptions,
      currentModel,
      handleModelChange,
      handleNewChat,
      // 拖拽相关
      isDragging,
      handleDrop,
      handleGlobalDragOver,
      handleGlobalDragLeave,
      handleGlobalDragEnd,
      handleGlobalDrop,
      checkDragLeave
    }
  }
}
</script>
<style scoped>
/* 全局布局：占满视口并禁用整页滚动 */
.home-container {
  height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #fff;
  overflow: hidden;
  margin: 0;
  padding: 0;
  position: relative; /* 新增：为全屏拖拽层提供定位上下文 */
}
/* 全屏拖拽覆盖层样式 */
.fullscreen-drop-area {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background-color: rgba(255, 255, 255, 0.85);
  z-index: 9999;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 2px dashed #667eea;
  transition: all 0.3s ease;
}
.fullscreen-drop-content {
  text-align: center;
  padding: 40px;
  border-radius: 12px;
  background-color: white;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.1);
}
/* 顶部栏 */
.top-area-wrapper {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 40px;
  background-color: #fff;
  border-bottom: 1px solid #e5e7eb;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05);
  min-height: 80px;
  box-sizing: border-box;
}
/* 包裹logo和模型切换 */
.logo-and-model-container {
  display: flex;
  align-items: center;
}
.logo-container {
  display: flex;
  flex-direction: column;
  margin-left: -30px;
  margin-top: -5px; /* 新增：整体向上移动5px（数值可根据需求调整，负数=上移，正数=下移） */
}
.tt-logo {
  width: 120px;
  height: auto;
}
.system-name {
  color: #333;
  font-size: 20px;
  font-weight: 500;
  margin-top: 5px;
  white-space: nowrap;
}
/* 模型切换样式：核心优化——未悬停仅黑色文字，悬停加深 */
.model-select-container {
  margin-left: 30px;
  display: flex;
  align-items: center;
}
/* 主按钮：未悬停时仅黑色文字，无多余背景/边框，保持胶囊圆角 */
.model-select {
  width: auto; /* 宽度自适应文字，避免固定宽度导致空白 */
  min-width: 120px; /* 最小宽度防止文字过短变形 */
}
.model-select .el-select__wrapper {
  border: 1px solid transparent !important; /* 未悬停时边框透明，不显示方框 */
  border-radius: 20px !important; /* 保持胶囊圆角，不随状态变化 */
  background-color: transparent !important; /* 未悬停时背景透明，仅显文字 */
  height: 36px !important;
  transition: all 0.2s ease !important;
  box-shadow: none !important; /* 取消阴影，避免未悬停时显容器感 */
}
/* 悬停时：文字加深+轻微浅背景，无其他多余样式 */
.model-select .el-select__wrapper:hover {
  border-color: transparent !important; /* 悬停仍无边框 */
  background-color: #f5f7fa !important; /* 轻微浅背景，提升交互感不刺眼 */
  color: #1e293b !important; /* 文字加深（深灰色，比黑色柔和） */
}
/* 点击后（focus）：完全不改变样式，避免状态跳动 */
.model-select .el-select__wrapper:focus-within {
  border-color: transparent !important;
  background-color: transparent !important;
  color: #333 !important; /* 保持未悬停时的黑色文字 */
  outline: none !important; /* 取消默认聚焦外框 */
}
/* 主按钮内部文字：未悬停黑色，悬停加深，居中对齐 */
.model-select .el-select__trigger {
  border: none !important;
  box-shadow: none !important;
  padding-left: 18px !important; /* 内边距适配文字，避免拥挤 */
  padding-right: 18px !important;
  display: flex;
  align-items: center;
  justify-content: center;
}
.model-select .el-input__inner {
  border: none !important;
  box-shadow: none !important;
  background-color: transparent !important;
  color: #333 !important; /* 未悬停时文字黑色 */
  font-size: 14px !important; /* 文字稍大，提升可读性 */
  height: 34px !important;
  padding-left: 0 !important;
  text-align: center !important; /* 文字居中，视觉更简洁 */
}
/* 悬停时文字颜色加深（同步触发器颜色） */
.model-select .el-select__wrapper:hover .el-input__inner {
  color: #1e293b !important; /* 深灰色，比#333更深，实现“加深”效果 */
}
/* 下拉面板：保持胶囊风格，不干扰主按钮样式 */
.model-select-popper {
  margin-top: 8px !important; /* 与主按钮保持间距，避免粘连 */
  border-radius: 12px !important; /* 面板圆角匹配胶囊风格 */
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.06) !important; /* 轻微阴影，提升层次 */
  border: 1px solid #f0f0f0 !important;
  width: auto !important; /* 面板宽度自适应选项文字 */
  min-width: 120px !important; /* 最小宽度与主按钮一致 */
  animation: popperSlideIn 0.25s ease forwards !important;
}
/* 下拉面板滑入动画：保持柔和过渡 */
@keyframes popperSlideIn {
  from {
    opacity: 0;
    transform: translateY(-5px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}
/* 下拉选项：未悬停黑色文字，悬停同主按钮浅背景 */
.model-option-item {
  height: 36px !important;
  display: flex !important;
  align-items: center !important;
  justify-content: center !important; /* 选项文字居中，与主按钮一致 */
  padding-left: 16px !important;
  padding-right: 16px !important;
  color: #333 !important; /* 选项未悬停黑色文字 */
}
.model-option-item:hover {
  background-color: #f5f7fa !important; /* 与主按钮悬停背景一致，风格统一 */
  color: #1e293b !important; /* 选项悬停文字加深 */
}
/* 选项文字：未悬停黑色，悬停加深 */
.option-label {
  font-size: 14px !important;
  color: inherit !important; /* 继承选项的颜色，无需额外定义 */
}
/* 选中选项：浅主色背景+主色文字，区分选中状态但不刺眼 */
.el-select-dropdown__item.selected {
  background-color: #f0f5ff !important; /* 主色浅调背景 */
  color: #667eea !important; /* 主色文字，清晰区分选中 */
}
.el-select-dropdown__item.selected .option-label {
  color: inherit !important;
}
/* 下拉箭头：未悬停黑色，悬停加深，与文字风格统一 */
.model-select .el-select__icon {
  color: #333 !important; /* 未悬停箭头黑色 */
  font-size: 14px !important;
}
.model-select .el-select__wrapper:hover .el-select__icon {
  color: #1e293b !important; /* 悬停箭头加深 */
}
/* 新聊天按钮样式 - 圆形悬停效果 */
.new-chat-container {
  padding: 8px 16px;
}
.new-chat-button {
  color: #667eea;
  transition: all 0.2s ease;
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 !important;
  border-radius: 50% !important;
}
.new-chat-button:hover {
  background-color: #f0f5ff !important;
}
/* 主体两栏布局 */
.page-body { flex: 1; display: flex; min-height: 0; }
/* -------------- 左侧历史栏（含用户卡片） -------------- */
.history-sidebar {
  width: 260px;
  transition: width 0.3s ease-in-out;
  background: #FAFAFA;
  border-right: 1px solid #e5e7eb;
  display: flex;
  flex-direction: column;
  overflow: hidden;
}
.history-sidebar.collapsed {
  width: 60px;
}
.history-header {
  padding: 12px 9px;
  font-weight: 600;
  color: #333;
  border-bottom: 1px solid #f0f0f0;
  display: flex;
  justify-content: space-between;
  align-items: center;
  cursor: pointer;
}
.history-sidebar.collapsed .history-header {
  padding: 12px 0;
  justify-content: center;
}
.history-header:hover {
  background-color: #ebeef5;
}
.toggle-icon {
  font-size: 18px;
  color: #666;
  transition: transform 0.2s ease;
}
.history-scroll {
  flex: 1;
  overflow-y: auto;
  transition: all 0.3s ease;
  max-height: calc(100vh - 140px); /* 确保有足够高度触发滚动 */
}
/* 自定义历史评估区域滚动条样式 */
.history-scroll::-webkit-scrollbar {
  width: 6px;
}
.history-scroll::-webkit-scrollbar-track {
  background: #f1f1f1;
  border-radius: 3px;
}
.history-scroll::-webkit-scrollbar-thumb {
  background: #c1c1c1;
  border-radius: 3px;
}
.history-scroll::-webkit-scrollbar-thumb:hover {
  background: #a8a8a8;
}
.history-item {
  margin-left: -18px; /* 负值向左调整 */
  display: flex; gap: 10px;
  padding: 10px 24px 10px 1px;/* 历史评估下方记录，文件向右收缩 */
  cursor: pointer;
  border-bottom: 1px dashed #f5f5f5; align-items: center; transition: background-color .2s ease;
}
.history-item:hover { background: #ebeef5; }
.history-dot { color: #667eea; font-size: 16px; flex-shrink: 0; }
.history-meta { min-width: 0; flex: 1; }
.history-title { font-size: 14px; color: #333; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.history-time { font-size: 12px; color: #999; margin-top: 2px; }
.history-delete-btn { color: #999; padding: 4px; visibility: hidden; transition: color .2s ease; }
.history-item:hover .history-delete-btn { visibility: visible; }
.history-delete-btn:hover { color: #ff4d4f; }
.history-empty { padding: 14px; color: #999; }
.user-profile-card {
  width: 100%;
  padding: 12px 16px;
  border-top: 1px solid #e5e7eb;
  background-color: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
  box-sizing: border-box;
  transition: all 0.3s ease-in-out;
}
.history-sidebar.collapsed .user-profile-card {
  padding: 12px 0;
  justify-content: center;
}
.history-sidebar.collapsed .user-name {
  display: none;
}
.user-icon {
  color: #667eea;
  font-size: 16px;
  flex-shrink: 0;
}
.user-name {
  font-size: 14px;
  font-weight: 500;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
/* -------------- 右侧主区域 -------------- */
.main-area {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-width: 0;
  position: relative;
  padding: 20px;
  box-sizing: border-box;
  align-items: center; /* 确保内容居中 */
}
.main-area.has-content {
  justify-content: flex-start;
}
.main-area:not(.has-content) {
  justify-content: center;
  align-items: center;
}
.result-scroll {
  flex: 1;
  overflow-y: auto;
  width: 100%;
  max-width: 800px;
  margin: 0 auto;
  box-sizing: border-box;
}
.result-display-area {
  width: 100%;
  padding: 20px;
  box-sizing: border-box;
  overflow: visible;
}
.agent-result {
  padding: 16px;
}
.result-label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: #666;
  margin-bottom: 8px;
}
.result-content {
  font-size: 14px;
  color: #333;
  line-height: 1.6;
  word-break: break-word;
}
.empty-state-container {
  position: absolute;
  top: 15%;
  left: 50%;
  transform: translate(-50%, -50%);
  text-align: center;
  width: 100%;
  max-width: 500px;
}
.empty-state {
  color: #999;
  text-align: center;
  padding: 20px 0;
}
.empty-icon {
  font-size: 64px;
  opacity: 0.3;
}
.loading-state {
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  color: #666;
  padding: 40px 0;
}
.loading-spinner { font-size: 32px; margin-bottom: 12px; }
.loading-text { font-size: 14px; }
.input-area-container {
  width: 100%;
  max-width: 800px;
  box-sizing: border-box;
  text-align: center;
  padding: 0 20px;
  margin-top: -190px;
}
.main-area.has-content .input-area-container {
  margin-top: 20px;
  margin-bottom: 20px;
}
/* 拖拽上传区域样式 */
.drop-area {
  width: 100%;
  padding: 30px 20px;
  margin-bottom: 20px;
  border: 2px dashed #e5e7eb;
  border-radius: 12px;
  text-align: center;
  transition: all 0.3s ease;
  box-sizing: border-box;
}
.drop-area:hover, .drop-area:has(.is-dragging) {
  border-color: #667eea;
  background-color: #f0f5ff;
}
.drop-area.is-dragging {
  border-color: #667eea;
  background-color: #f0f5ff;
}
.drop-icon {
  font-size: 48px;
  color: #667eea;
  margin-bottom: 12px;
}
.drop-text {
  font-size: 16px;
  color: #333;
  margin-bottom: 6px;
}
.drop-subtext {
  font-size: 12px;
  color: #999;
}
.prompt-text {
  font-size: 24px;
  color: #333;
  margin-bottom: 24px;
  font-weight: 500;
  line-height: 1.6;
}
.input-area-wrapper {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  box-sizing: border-box;
}
/* -------------- 核心：输入组样式（保留外层边框，隐藏内部按钮分隔线） -------------- */
.input-group {
  display: flex;
  align-items: center;
  width: 100%;
  background-color: #fff;
  border-radius: 32px;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.05); /* 外层轻微阴影，增强立体感 */
  overflow: hidden; /* 关键：隐藏子元素溢出的边框 */
  border: 1px solid #e5e7eb; /* 保留外层整体边框 */
  box-sizing: border-box;
  height: 55px;
}
/* 隐藏按钮之间的竖线 */
.input-group > .plus-btn:first-child {
  border-right: none !important; /* 彻底隐藏右侧分隔线 */
  margin-right: -1px; /* 抵消1px边框间隙 */
}
.input-group > .plus-btn:last-child {
  border-left: none !important; /* 彻底隐藏左侧分隔线 */
  margin-left: -1px; /* 抵消1px边框间隙 */
}
/* 上传提示文本样式 */
.upload-prompt {
  flex: 1;
  height: 100%;
  display: flex;
  align-items: center;
  padding: 0 16px;
  font-size: 16px;
  color: #999;
  box-sizing: border-box;
}
/* 文件容器：与输入框内边距对齐，保持视觉一致 */
.file-container {
  flex: 1;
  display: flex;
  align-items: center;
  padding: 0 16px !important; /* 同步输入框内边距 */
  height: 100%;
  box-sizing: border-box;
}
.file-item {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 8px;
  border: none !important; /* 确保文件项无边框 */
  background-color: #f9fafb; /* 浅背景区分区域，不影响外层边框 */
  border-radius: 16px;
  height: 36px;
  box-sizing: border-box;
  max-width: 400px;
}
.file-icon {
  color: #667eea;
  font-size: 14px;
}
.file-name {
  font-size: 12px;
  color: #333;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  flex: 1;
}
.file-size {
  font-size: 11px;
  color: #999;
}
.file-remove-btn {
  color: #ff4d4f;
  padding: 2px;
  font-size: 12px;
}
.file-remove-btn:hover .remove-icon {
  transform: scale(1.1);
  transition: transform 0.2s ease;
}
/* 图标通用样式：确保正常渲染 */
.el-icon {
  color: inherit;
  font-size: inherit;
  width: 1em;
  height: 1em;
}
</style>