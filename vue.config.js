const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  transpileDependencies: true,
  // 添加代理配置
  devServer: {
    proxy: {
      // 匹配所有以 '/api' 开头的请求路径
      '/api': {
        target: 'http://localhost:8081', // 后端接口的实际域名和端口
        changeOrigin: true, // 开启跨域代理（关键配置，模拟同源请求）
        // 如果后端接口本身没有 '/api' 前缀，需要用下面的配置去掉
        // 例如后端实际接口是 '/auth/login'，则这里需要将 '/api/auth/login' 重写为 '/auth/login'
        // pathRewrite: { '^/api': '' }
        // （根据你的后端接口实际路径决定是否开启，默认先不开启）
      }
    }
  }
})
