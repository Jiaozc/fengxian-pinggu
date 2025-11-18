import { createApp } from 'vue'
import App from './App.vue'
import router from './router'  // 导入已配置好的路由实例（假设路由文件在src/router/index.js）
import ElementPlus from 'element-plus'
import 'element-plus/dist/index.css'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)

// 注册 Element Plus 图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
    app.component(`ElIcon${key}`, component)
}

// 使用路由和ElementPlus
app.use(router)
app.use(ElementPlus)
app.mount('#app')