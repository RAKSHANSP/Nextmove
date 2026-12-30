import { Response } from 'express';

export class SseHub {
  private readonly clients = new Set<Response>();

  addClient(res: Response, initialPayload: unknown): void {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });
    res.write(`event: snapshot\ndata: ${JSON.stringify(initialPayload)}\n\n`);
    this.clients.add(res);

    res.on('close', () => {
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
