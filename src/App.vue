<!-- src/App.vue -->
<template>
  <router-view />
</template>

<script>
export default { name: 'App' }
</script>

<style>
/* 全局重置：去掉页面四周的空白 */
html, body, #app { height: 100%; }
body { margin: 0; padding: 0; background: #f7f7f8; }

/* ✅ 关键：不要再给 #app 加 margin-top */
#app {
  /* 删掉 margin-top: 60px; */
  /* 也无需 text-align: center; 这会影响全局排版 */
}

/* 可选：统一盒模型 */
*, *::before, *::after { box-sizing: border-box; }
</style>
