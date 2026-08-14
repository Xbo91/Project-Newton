import { OpenClawCommandRequest, OpenClawCommandResponse } from '../types/tutor';

export class OpenClawClient {
  private gatewayUrl: string;

  constructor(gatewayUrl = 'http://127.0.0.1:18790') {
    this.gatewayUrl = gatewayUrl;
  }

  /**
   * Health check to test if local OpenClaw gateway daemon is online
   */
  async checkHealth(): Promise<boolean> {
    try {
      const response = await fetch(`${this.gatewayUrl}/health`, {
        method: 'GET',
        headers: { 'Content-Type': 'application/json' },
      });
      return response.ok;
    } catch {
      return false; // Gateway not connected yet
    }
  }

  /**
   * Send user tutor command to OpenClaw gateway with spatial zone allocation.
   * No mock fallback — if the gateway is down, we return a clear error.
   */
  async sendCommand(request: OpenClawCommandRequest & { zoneIndex?: number }): Promise<OpenClawCommandResponse> {
    try {
      const response = await fetch(`${this.gatewayUrl}/v1/tutor/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        const errorBody = await response.json().catch(() => ({}));
        const errorMsg = (errorBody as { error?: string }).error || `Gateway returned status ${response.status}`;
        throw new Error(errorMsg);
      }

      return await response.json();
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unknown error';
      console.error('OpenClaw Gateway error:', errMsg);
      return {
        status: 'error',
        reasoning: 'Gateway connection failed.',
        response: `OpenClaw Gateway is not responding: ${errMsg}. Make sure the gateway server is running.`,
        actions: [],
      };
    }
  }
}

export const openclawService = new OpenClawClient();
