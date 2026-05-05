import Groq from 'groq-sdk'
import dotenv from 'dotenv'
import { SYSTEM_PROMPT } from './config.js'

dotenv.config()

const groq = new Groq({ apiKey: process.env.GROQ_API_KEY })
const conversations = new Map()

export async function getAIResponse(userId, userMessage) {
  if (!conversations.has(userId)) {
    conversations.set(userId, [])
  }

  const history = conversations.get(userId)
  history.push({ role: 'user', content: userMessage })

  const recentHistory = history.slice(-20)

  const response = await groq.chat.completions.create({
    model: 'llama-3.3-70b-versatile',
    max_tokens: 500,
    messages: [
      { role: 'system', content: SYSTEM_PROMPT },
      ...recentHistory,
    ],
  })

  const assistantMessage = response.choices[0].message.content
  history.push({ role: 'assistant', content: assistantMessage })

  return assistantMessage
}

export function clearConversation(userId) {
  conversations.delete(userId)
  console.log(`🗑️  Conversación de ${userId} reiniciada`)
}
