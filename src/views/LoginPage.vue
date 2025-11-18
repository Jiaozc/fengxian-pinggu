<template>
  <div class="login-container">
    <!-- 装饰元素 -->
    <div class="decor-element top-left"></div>
    <div class="decor-element bottom-right"></div>
    <div class="login-box">
      <!-- 品牌标识 -->
      <div class="brand-logo">
        <div class="logo-icon">
          <i class="el-icon-shield"></i>
        </div>
        <h1>智能评估系统</h1>
      </div>
      <div class="login-header">
        <h2>账户登录</h2>
        <p>请输入您的账号和密码</p>
      </div>
      <el-form
          :model="loginForm"
          :rules="loginRules"
          ref="loginFormRef"
          class="login-form"
          @keyup.enter="handleLogin"
      >
        <el-form-item prop="username">
          <el-input
              v-model="loginForm.username"
              placeholder="请输入用户名"
              prefix-icon="el-icon-user"
              size="large"
              class="input-field"
          ></el-input>
        </el-form-item>
        <el-form-item prop="password">
          <el-input
              v-model="loginForm.password"
              type="password"
              placeholder="请输入密码"
              prefix-icon="el-icon-lock"
              size="large"
              show-password
              class="input-field"
          ></el-input>
        </el-form-item>
        <div class="form-actions">
          <el-checkbox v-model="rememberMe" class="remember-checkbox">记住我</el-checkbox>
          <a href="#" class="forgot-link">忘记密码?</a>
        </div>
        <el-form-item>
          <el-button
              :loading="loading"
              type="primary"
              size="large"
              @click="handleLogin"
              class="login-btn"
          >
            <template #default>
              <span v-if="!loading">登录</span>
              <span v-else>
                <i class="el-icon-loading"></i> 登录中...
              </span>
            </template>
          </el-button>
        </el-form-item>
      </el-form>
      <div class="login-footer">
        <p>© 2025 农民工工资管理风险智能预警平台 | v1.0.0</p>
      </div>
    </div>
  </div>
</template>

<script>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { login } from '@/utils/request'

export default {
  name: 'LoginPage',
  setup() {
    const router = useRouter()
    const loginFormRef = ref()
    const loading = ref(false)
    const rememberMe = ref(false)

    // 登录表单数据
    const loginForm = reactive({
      username: '',
      password: ''
    })

    // 表单验证规则
    const loginRules = {
      username: [
        { required: true, message: '请输入用户名', trigger: 'blur' }
      ],
      password: [
        { required: true, message: '请输入密码', trigger: 'blur' }
      ]
    }

    // 登录处理函数
    const handleLogin = () => {
      loginFormRef.value.validate((valid) => {
        if (valid) {
          loading.value = true
          // 调用登录API
          login(loginForm)
              .then(response => {
                ElMessage.success('登录成功')
                // 存储token和用户信息
                localStorage.setItem('token', response.data?.token || '')
                const userInfo = response.data?.userInfo || {}
                localStorage.setItem('userInfo', JSON.stringify(userInfo))
                // 处理"记住我"功能
                if (rememberMe.value) {
                  localStorage.setItem('rememberedUser', JSON.stringify({
                    username: loginForm.username
                  }))
                } else {
                  localStorage.removeItem('rememberedUser')
                }
                // 跳转到主页
                router.push('/home')
              })
              .catch(error => {
                console.error('登录错误:', error)
                ElMessage.error('登录失败，请检查账号密码或网络连接')
              })
              .finally(() => {
                loading.value = false
              })
        }
      })
    }

    // 初始化表单：读取"记住的用户"信息
    const initForm = () => {
      try {
        const rememberedUser = localStorage.getItem('rememberedUser')
        if (rememberedUser) {
          const user = JSON.parse(rememberedUser)
          loginForm.username = user.username || ''
          rememberMe.value = true
        }
      } catch (error) {
        console.error('解析记住的用户信息失败:', error)
        localStorage.removeItem('rememberedUser')
      }
    }

    // 执行初始化
    initForm()

    return {
      loginFormRef,
      loginForm,
      loginRules,
      loading,
      rememberMe,
      handleLogin
    }
  }
}
</script>

<style scoped>
/* 登录页面容器：添加背景图 + 控制登录框左移 */
.login-container {
  display: flex;
  justify-content: flex-start; /* 左对齐，实现登录框左移 */
  align-items: center;
  min-height: 100vh;
  /* 背景图配置（路径对应 src/assets/denglu-beijng.png） */
  background-image: url('@/assets/denglu-beijng.png');
  background-size: cover; /* 背景图铺满容器，保持比例 */
  background-repeat: no-repeat; /* 禁止背景图重复 */
  background-position: center center; /* 背景图居中显示 */
  background-color: #ffffff; /* 图片加载失败时的 fallback 背景 */
  position: relative;
  padding: 20px 20px 20px 80px; /* 左内边距控制左移距离（可调整80px数值） */
  overflow: hidden;
}

/* 装饰元素（原有样式保留） */
.decor-element {
  position: absolute;
  width: 300px;
  height: 300px;
  border-radius: 50%;
  opacity: 0.05;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  z-index: 1;
}
.top-left {
  top: -150px;
  left: -150px;
}
.bottom-right {
  bottom: -150px;
  right: -150px;
}

/* 登录框（原有样式保留，继承左移效果） */
.login-box {
  width: 100%;
  max-width: 420px;
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.08);
  overflow: hidden;
  position: relative;
  z-index: 2;
  transition: transform 0.3s ease, box-shadow 0.3s ease;
  animation: fadeIn 0.5s ease forwards;
}
.login-box:hover {
  transform: translateY(-5px);
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.12);
}

/* 品牌标识（原有样式保留） */
.brand-logo {
  text-align: center;
  padding: 30px 0 10px;
  animation: fadeIn 0.5s ease forwards;
  opacity: 0;
  animation-delay: 0.1s;
}
.logo-icon {
  width: 60px;
  height: 60px;
  margin: 0 auto 15px;
  border-radius: 50%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 28px;
}
.brand-logo h1 {
  margin: 0;
  font-size: 20px;
  color: #333;
  font-weight: 600;
}

/* 登录头部（原有样式保留） */
.login-header {
  padding: 0 30px 20px;
  text-align: center;
  animation: fadeIn 0.5s ease forwards;
  opacity: 0;
  animation-delay: 0.2s;
}
.login-header h2 {
  margin: 0 0 8px;
  font-size: 22px;
  color: #2c3e50;
  font-weight: 500;
}
.login-header p {
  margin: 0;
  color: #999;
  font-size: 14px;
}

/* 登录表单（原有样式保留） */
.login-form {
  padding: 0 30px 30px;
  animation: fadeIn 0.5s ease forwards;
  opacity: 0;
  animation-delay: 0.3s;
}
.input-field {
  border-radius: 8px;
  transition: border-color 0.3s ease, box-shadow 0.3s ease;
}
.input-field:focus-within {
  border-color: #667eea;
  box-shadow: 0 0 0 2px rgba(102, 126, 234, 0.2);
}

/* 表单操作区（原有样式保留） */
.form-actions {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin: 10px 0 20px;
  font-size: 14px;
}
.remember-checkbox {
  color: #666;
}
.forgot-link {
  color: #667eea;
  text-decoration: none;
  transition: color 0.2s ease;
}
.forgot-link:hover {
  color: #556bc8;
  text-decoration: underline;
}

/* 登录按钮（原有样式保留） */
.login-btn {
  width: 100%;
  height: 48px;
  border-radius: 8px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: none;
  font-size: 16px;
  transition: all 0.3s ease;
}
.login-btn:hover {
  background: linear-gradient(135deg, #556bc8 0%, #68429b 100%);
  transform: translateY(-2px);
}
.login-btn:active {
  transform: translateY(0);
}

/* 登录页脚（原有样式保留） */
.login-footer {
  padding: 20px;
  text-align: center;
  border-top: 1px solid #f5f5f5;
  color: #bbb;
  font-size: 12px;
  animation: fadeIn 0.5s ease forwards;
  opacity: 0;
  animation-delay: 0.4s;
}

/* 渐入动画（原有样式保留） */
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 响应式优化：小屏幕（手机）恢复居中，避免左移导致遮挡 */
@media (max-width: 768px) {
  .login-container {
    justify-content: center;
    padding-left: 20px; /* 取消左内边距 */
    background-size: cover; /* 优化小屏幕背景显示 */
  }
}
</style>