// lib/agents/run.ts
// Fait travailler un agent : documents déposés + demande → résultat structuré.
import Anthropic from '@anthropic-ai/sdk'
import { getAnthropicClient } from '@/lib/ai/client'
import type { Agent, Pole } from './catalogue'
import { buildAgentSystemPrompt, buildUserInstruction, type ProjetContexte } from './prompt'
import { toContentBlocks, type FichierDepose } from './documents'
import { MISSION_RESULT_SCHEMA, parseMissionResult, type MissionResult } from './types'

export const MISSION_MODEL = 'claude-opus-5-5'
export const MISSION_MAX_TOKENS = 32000
export const MISSION_EFFORT = 'medium' as const

export class MissionError extends Error {}

export type MissionRun = {
  result: MissionResult
  model: string
  inputTokens: number
  outputTokens: number
}

type Params = {
  agent: Agent
  pole: Pole
  projet: ProjetContexte | null
  demande: string
  fichiers: FichierDepose[]
  onRedaction?: (caracteres: number) => void
}

export async function runMission({ agent, pole, projet, demande, fichiers, onRedaction }: Params): Promise<MissionRun> {
  const blocks = await toContentBlocks(fichiers)
  const client = getAnthropicClient()

  let message: Anthropic.Message
  try {
    const stream = client.messages.stream({
      model: MISSION_MODEL,
      max_tokens: MISSION_MAX_TOKENS,
      system: buildAgentSystemPrompt(agent, pole, projet),
      output_config: {
        effort: MISSION_EFFORT,
        format: { type: 'json_schema', schema: MISSION_RESULT_SCHEMA },
      },
      messages: [
        {
          role: 'user',
          content: [...blocks, { type: 'text', text: buildUserInstruction(demande, fichiers.map((f) => f.name)) }],
        },
      ],
    })
    let ecrit = 0
    stream.on('text', (delta) => {
      ecrit += delta.length
      onRedaction?.(ecrit)
    })
    message = await stream.finalMessage()
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      throw new MissionError("La clé d'accès à Claude est refusée. Vérifiez ANTHROPIC_API_KEY.")
    }
    if (err instanceof Anthropic.RateLimitError) {
      throw new MissionError('Trop de demandes en même temps. Réessayez dans une minute.')
    }
    if (err instanceof Anthropic.BadRequestError) {
      throw new MissionError(`La demande a été refusée par Claude : ${err.message}`)
    }
    if (err instanceof Anthropic.APIError) {
      throw new MissionError(`Claude ne répond pas (erreur ${err.status ?? 'réseau'}). Réessayez.`)
    }
    throw err
  }

  if (message.stop_reason === 'refusal') {
    throw new MissionError("L'agent n'a pas pu traiter cette demande. Reformulez-la ou retirez le document en cause.")
  }
  if (message.stop_reason === 'max_tokens') {
    throw new MissionError('Le résultat est trop long pour une seule mission. Demandez un livrable à la fois.')
  }

  const texte = message.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')

  let brut: unknown
  try {
    brut = JSON.parse(texte)
  } catch {
    throw new MissionError("Le résultat de l'agent est illisible. Relancez la mission.")
  }

  return {
    result: parseMissionResult(brut),
    model: message.model,
    inputTokens: message.usage.input_tokens,
    outputTokens: message.usage.output_tokens,
  }
}
