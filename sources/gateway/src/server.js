import { createApp } from './app.js'
import { loadConfig } from './config/index.js'

const config = loadConfig()
if (!config.googleClientId) console.warn('gateway: GOOGLE_CLIENT_ID vacío, todo token se rechazará con 401')
if (config.allowedOrigins.length === 0) console.warn('gateway: ALLOWED_ORIGINS vacío, ningún origen tendrá CORS')
console.log(`gateway: servicio Go en ${config.tasksServiceUrl}, SERVICE_AUTH=${config.serviceAuth}`)

createApp({ config }).listen(config.port, () => console.log(`gateway escuchando en :${config.port}`))
