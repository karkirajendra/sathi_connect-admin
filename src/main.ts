import { createApp } from 'vue'
import App from './App.vue'
import { registerPlugins } from '@/utils/plugins'

import '@fontsource-variable/inter'
import '@styles/template/index.scss'
import '@/assets/styles/styles.scss'
import 'vue3-perfect-scrollbar/style.css'
import 'remixicon/fonts/remixicon.css'

const app = createApp(App)

registerPlugins(app)

app.mount('#app')
