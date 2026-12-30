import { Response } from 'express';

export class SseHub {
  private readonly clients = new Set<Response>();

  addClient(res: Response, initialPayload: unknown): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write(`event: snapshot\ndata: ${JSON.stringify(initialPayload)}\n\n`);
    this.clients.add(res);

    // Keep reverse proxies (e.g. Render/nginx) from closing idle SSE streams
    const keepalive = setInterval(() => {
      try {
        res.write(': keepalive\n\n');
      } catch {
        clearInterval(keepalive);
        this.clients.delete(res);
      }
    }, 20000);

    res.on('close', () => {
      clearInterval(keepalive);
      this.clients.delete(res);
    });
  }

  broadcast(eventName: string, payload: unknown): void {
    const packet = `event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`;
    for (const res of this.clients) {
      try {
        res.write(packet);
      } catch {
        this.clients.delete(res);
      }
    }
  }
}
