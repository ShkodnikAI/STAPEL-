/** Тестовые двойки провайдеров (L2). Реальный HTTP — W03-003. Секретов здесь нет. */
import type { ChatRequest, ChatResponse, Provider } from './types.ts';
import { ProviderError } from './types.ts';

export function echoResponse(req: ChatRequest): ChatResponse {
  const input = req.messages.map((m) => m.content).join(' ');
  return { text: `echo:${input.slice(0, 40)}`, inputTokens: Math.ceil(input.length / 4), outputTokens: 8 };
}

export class EchoProvider implements Provider {
  constructor(public name: string) {}
  async chat(req: ChatRequest): Promise<ChatResponse> {
    return echoResponse(req);
  }
}

/** Провайдер с заданной последовательностью отказов; после неё — успех. */
export class ScriptedProvider implements Provider {
  private call = 0;
  constructor(public name: string, private failures: (number | 'timeout' | 'network')[]) {}
  async chat(req: ChatRequest): Promise<ChatResponse> {
    const status = this.failures[this.call++];
    if (status !== undefined) throw new ProviderError(`scripted failure ${status}`, status, this.name);
    return echoResponse(req);
  }
}
