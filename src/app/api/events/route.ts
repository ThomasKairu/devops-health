import { NextRequest } from 'next/server';
import { requireSession } from '@/lib/auth/session';
import { createRedisSubscriber } from '@/lib/redis/client';
import { userEventsChannel } from '@/lib/redis/keys';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const { data } = await requireSession();
  const channel = userEventsChannel(data.userId);
  const subscriber = createRedisSubscriber();
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      controller.enqueue(encoder.encode(': connected\n\n'));
      await subscriber.subscribe(channel);
      subscriber.on('message', (_channel, message) => {
        controller.enqueue(encoder.encode(`event: ops\ndata: ${message}\n\n`));
      });
      const heartbeat = setInterval(() => {
        controller.enqueue(encoder.encode(': heartbeat\n\n'));
      }, 25_000);
      request.signal.addEventListener('abort', async () => {
        clearInterval(heartbeat);
        await subscriber.unsubscribe(channel);
        subscriber.disconnect();
        controller.close();
      });
    },
    async cancel() {
      await subscriber.unsubscribe(channel);
      subscriber.disconnect();
    }
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-cache, no-transform',
      connection: 'keep-alive'
    }
  });
}
