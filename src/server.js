import express from 'express'
import dotenv from 'dotenv'
import { getAIResponse, clearConversation } from './ai.js'
import { sendMessage, markAsRead } from './whatsapp.js'

dotenv.config()

const app = express()
app.use(express.json())

// ─── Verificación del webhook (Meta lo llama una vez al configurar) ───────────
app.get('/webhook', (req, res) => {
  const mode = req.query['hub.mode']
  const token = req.query['hub.verify_token']
  const challenge = req.query['hub.challenge']

  if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
    console.log('✅ Webhook verificado por Meta')
    return res.status(200).send(challenge)
  }

  console.warn('❌ Token de verificación incorrecto')
  res.sendStatus(403)
})

// ─── Recepción de mensajes ────────────────────────────────────────────────────
app.post('/webhook', async (req, res) => {
  res.sendStatus(200) // Responder rápido a Meta

  try {
    const body = req.body
    if (body.object !== 'whatsapp_business_account') return

    const entry = body.entry?.[0]
    const change = entry?.changes?.[0]
    const value = change?.value

    if (!value?.messages?.length) return

    const msg = value.messages[0]
    const from = msg.from
    const messageId = msg.id

    // Solo procesar mensajes de texto
    if (msg.type !== 'text') return

    const text = msg.text.body.trim()
    const senderName = value.contacts?.[0]?.profile?.name || 'Cliente'

    console.log(`\n📩 ${senderName} (${from}): ${text}`)

    // Marcar como leído
    await markAsRead(messageId)

    // Comando reset
    if (text.toLowerCase() === '/reset') {
      clearConversation(from)
      await sendMessage(from, '🔄 Conversación reiniciada. ¡Hola! ¿En qué te puedo ayudar?')
      return
    }

    // Obtener respuesta de IA
    const response = await getAIResponse(from, text)
    await sendMessage(from, response)

    console.log(`✉️  Primo: ${response.substring(0, 80)}...`)

  } catch (error) {
    console.error('❌ Error:', error.message)
  }
})

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/', (req, res) => {
  res.json({
    status: 'online',
    bot: 'Primo - Primates Agency',
    version: '1.0.0',
  })
})

// ─── Iniciar servidor ─────────────────────────────────────────────────────────
const PORT = process.env.PORT || 3000
app.listen(PORT, () => {
  console.log('🐒 Primo - Bot de Primates Agency')
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━')
  console.log(`✅ Servidor corriendo en puerto ${PORT}`)
  console.log(`🔗 Webhook: https://TU-URL.railway.app/webhook\n`)
})
