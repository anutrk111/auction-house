import { Injectable } from '@nestjs/common';

interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

@Injectable()
export class OpenaiService {
  private apiKey: string | undefined;
  private readonly timeoutMs: number;

  constructor() {
    this.apiKey = process.env.OPENAI_API_KEY;
    this.timeoutMs = parseInt(process.env.OPENAI_TIMEOUT_MS || '30000', 10);
  }

  isAvailable(): boolean {
    return !!this.apiKey;
  }

  async chat(messages: ChatMessage[], options?: { temperature?: number; maxTokens?: number }) {
    if (!this.apiKey) {
      return null;
    }

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages,
        temperature: options?.temperature ?? 0.7,
        max_tokens: options?.maxTokens ?? 1024,
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`OpenAI API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    return {
      content: data.choices[0].message.content,
      modelUsed: data.model,
      tokensUsed: data.usage?.total_tokens,
    };
    } catch (err: any) {
      clearTimeout(timeout);
      if (err?.name === 'AbortError') {
        throw new Error('OpenAI API request timed out');
      }
      throw err;
    }
  }

  async getEmbedding(text: string): Promise<number[] | null> {
    if (!this.apiKey) return null;

    const embedController = new AbortController();
    const embedTimeout = setTimeout(() => embedController.abort(), this.timeoutMs);

    try {
      const response = await fetch('https://api.openai.com/v1/embeddings', {
        signal: embedController.signal,
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${this.apiKey}`,
      },
      body: JSON.stringify({
        model: 'text-embedding-3-small',
        input: text,
      }),
    });

    clearTimeout(embedTimeout);

    if (!response.ok) return null;

    const data = await response.json();
    return data.data[0].embedding;
    } finally {
      clearTimeout(embedTimeout);
    }
  }
}
