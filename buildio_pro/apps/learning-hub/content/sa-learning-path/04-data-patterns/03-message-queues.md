# Message Queues & Event Streaming

> **Interview one-liner**: "Queues decouple producers from consumers. Use RabbitMQ for task distribution, Kafka for event streaming, SQS for simple cloud queues."

---

## Why Queues? The Core Problem

```
WITHOUT queue (synchronous):
  User → API → Send Email (3s) → Resize Image (5s) → Notify Partners (2s) → Response
  Total: 10 seconds. User waits.

WITH queue (asynchronous):
  User → API → Queue email job → Queue image job → Queue notify job → Response (50ms)
  Workers process jobs in background. User doesn't wait.
```

**Interview fact**: "Queues let me turn a 10-second synchronous request into a 50ms response by deferring non-critical work."

---

## Message Queue vs Event Stream — KNOW THE DIFFERENCE

```
MESSAGE QUEUE (RabbitMQ, SQS):
  Producer → [Queue] → ONE Consumer processes it → Message DELETED
  Think: "Work to be done" — tasks, jobs, commands
  Once processed, it's gone.

EVENT STREAM (Kafka, Kinesis):
  Producer → [Topic/Log] → MANY Consumers read it → Messages STAY (retention)
  Think: "Something that happened" — events, facts, audit trail
  Multiple consumers can read the same event independently.
```

| Aspect | Message Queue | Event Stream |
| --- | --- | --- |
| **Model** | One consumer per message | Many consumers per event |
| **After processing** | Message deleted | Event stays (retention period) |
| **Ordering** | Not guaranteed (usually) | Guaranteed per partition |
| **Replay** | Can't re-read | Can replay from any point in time |
| **Use case** | Send email, process payment | Event sourcing, analytics, audit |
| **Examples** | RabbitMQ, SQS, BullMQ | Kafka, Kinesis, Pulsar |

---

## Pattern 1: Work Queue (Task Distribution)

```
                    ┌──► Worker 1 (processes email 1)
Producer ──► Queue ─┼──► Worker 2 (processes email 2)
                    └──► Worker 3 (processes email 3)

Each message goes to EXACTLY ONE worker.
Workers compete for messages.
```

```javascript
// ── BullMQ (Redis-backed queue for Node.js) ──
const { Queue, Worker } = require('bullmq');
const connection = { host: 'localhost', port: 6379 };

// PRODUCER: API endpoint queues work
const emailQueue = new Queue('emails', { connection });

app.post('/orders', async (req, res) => {
  const order = await createOrder(req.body);

  // Fire-and-forget: queue email, don't wait
  await emailQueue.add('order-confirmation', {
    orderId: order.id,
    email: req.user.email,
    items: order.items,
  }, {
    attempts: 3,                           // Retry 3 times
    backoff: { type: 'exponential', delay: 2000 },  // 2s, 4s, 8s
    removeOnComplete: 1000,                // Keep last 1000 completed jobs
    removeOnFail: 5000,                    // Keep last 5000 failed for debugging
  });

  res.status(201).json({ orderId: order.id });  // 50ms response
});

// CONSUMER: Separate process (or separate server) processes jobs
const emailWorker = new Worker('emails', async (job) => {
  const { orderId, email, items } = job.data;

  console.log(`Processing email for order ${orderId}, attempt ${job.attemptsMade + 1}`);

  await sendEmail({ to: email, subject: `Order #${orderId}`, body: formatOrder(items) });

  // If this throws, BullMQ retries automatically
}, { connection, concurrency: 5 });

emailWorker.on('completed', (job) => console.log(`Job ${job.id} done`));
emailWorker.on('failed', (job, err) => console.error(`Job ${job.id} failed:`, err.message));
```

---

## Pattern 2: Pub/Sub (Fan-Out)

```
                    ┌──► Notification Service (sends push notification)
Order Event ──►─────┼──► Analytics Service (records metrics)
                    ├──► Inventory Service (reduces stock)
                    └──► Email Service (sends confirmation)

ONE event → MANY consumers. Each gets a COPY.
```

```javascript
// ── Redis Pub/Sub (simplest pub/sub) ──
const Redis = require('ioredis');
const publisher = new Redis();
const subscriber = new Redis();

// PUBLISHER: when an order is created
async function onOrderCreated(order) {
  await publisher.publish('order:created', JSON.stringify({
    orderId: order.id,
    userId: order.userId,
    total: order.total,
    items: order.items,
    timestamp: Date.now(),
  }));
}

// SUBSCRIBER 1: Notification Service
subscriber.subscribe('order:created');
subscriber.on('message', (channel, message) => {
  if (channel === 'order:created') {
    const order = JSON.parse(message);
    sendPushNotification(order.userId, `Order #${order.orderId} confirmed!`);
  }
});

// SUBSCRIBER 2: Analytics Service (different process)
subscriber2.subscribe('order:created');
subscriber2.on('message', (channel, message) => {
  const order = JSON.parse(message);
  recordMetric('orders.total', order.total);
});
```

**Redis Pub/Sub limitation**: If a subscriber is offline, it MISSES messages. No persistence. For reliable pub/sub, use Kafka or RabbitMQ exchanges.

---

## Pattern 3: Dead Letter Queue (DLQ)

```
Main Queue → Worker tries 3 times → All fail → Move to Dead Letter Queue
  ↓
DLQ holds failed messages for manual inspection / re-processing
```

```javascript
// BullMQ with Dead Letter handling
const emailWorker = new Worker('emails', async (job) => {
  const result = await sendEmail(job.data);
  if (!result.success) {
    throw new Error(`Email send failed: ${result.error}`);
    // BullMQ retries automatically (up to attempts limit)
  }
}, {
  connection,
  concurrency: 5,
});

// After all retries exhausted → job lands in "failed" state
emailWorker.on('failed', async (job, err) => {
  if (job.attemptsMade >= job.opts.attempts) {
    // Move to DLQ for manual review
    const dlq = new Queue('emails-dlq', { connection });
    await dlq.add('failed-email', {
      originalJob: job.data,
      error: err.message,
      failedAt: new Date().toISOString(),
      attempts: job.attemptsMade,
    });

    // Alert the ops team
    console.error(`[DLQ] Email job exhausted retries: ${job.id}`);
    await alertOpsTeam(`Email DLQ: job ${job.id} failed after ${job.attemptsMade} attempts`);
  }
});
```

**Interview line**: "I always configure a Dead Letter Queue. Failed messages shouldn't disappear — they need to be reviewed and replayed."

---

## Apache Kafka — When You Need Event Streaming

```
Kafka is NOT a queue — it's an ordered, persistent, distributed LOG.

Producer writes → Topic (partitioned) → Consumers read at their own pace

Partition 0: [msg1] [msg3] [msg5] [msg7]
Partition 1: [msg2] [msg4] [msg6] [msg8]

Consumer Group A: reads from both partitions (parallel processing)
Consumer Group B: ALSO reads from both partitions (independent)
```

### When Kafka vs Queue

| Scenario | Kafka | Queue (RabbitMQ/SQS) |
| --- | --- | --- |
| "Process this payment" | ❌ | ✅ One consumer must handle it |
| "Order was created" (many listeners) | ✅ | ⚠️ (need exchange/fanout) |
| Need to replay events | ✅ | ❌ Messages are deleted |
| Event sourcing | ✅ | ❌ |
| Simple background jobs | ❌ Overkill | ✅ |
| 1M+ events/second | ✅ | ❌ |
| Audit trail | ✅ (retention) | ❌ |

### Kafka Concepts — The Essentials

```
TOPIC:           Like a category. "order-events", "user-events"
PARTITION:       A topic is split into partitions for parallelism
OFFSET:          Position in a partition. Consumer tracks where it's read up to.
CONSUMER GROUP:  Group of consumers that share partitions. Each partition = 1 consumer.
RETENTION:       Messages stay for N days (default 7). Can replay from any offset.
```

```javascript
// ── Kafka producer (using kafkajs) ──
const { Kafka } = require('kafkajs');
const kafka = new Kafka({ brokers: ['kafka:9092'] });
const producer = kafka.producer();

await producer.connect();

// Publish an order event
await producer.send({
  topic: 'order-events',
  messages: [{
    key: `order-${orderId}`,           // Same key → same partition → ordering guaranteed
    value: JSON.stringify({
      eventType: 'ORDER_CREATED',
      orderId,
      userId,
      items,
      total,
      timestamp: new Date().toISOString(),
    }),
  }],
});

// ── Kafka consumer ──
const consumer = kafka.consumer({ groupId: 'notification-service' });
await consumer.connect();
await consumer.subscribe({ topic: 'order-events', fromBeginning: false });

await consumer.run({
  eachMessage: async ({ topic, partition, message }) => {
    const event = JSON.parse(message.value.toString());

    switch (event.eventType) {
      case 'ORDER_CREATED':
        await sendNotification(event.userId, `Order #${event.orderId} placed!`);
        break;
      case 'ORDER_SHIPPED':
        await sendNotification(event.userId, `Order #${event.orderId} shipped!`);
        break;
    }
    // Offset committed automatically — won't re-process this message
  },
});
```

---

## AWS SQS — The Simplest Cloud Queue

```
STANDARD Queue:
  - At-least-once delivery (might get duplicates)
  - Best-effort ordering
  - Unlimited throughput

FIFO Queue:
  - Exactly-once processing
  - Strict ordering
  - 300 messages/sec (3000 with batching)
```

```javascript
// AWS SQS with Node.js
const { SQSClient, SendMessageCommand, ReceiveMessageCommand, DeleteMessageCommand } = require('@aws-sdk/client-sqs');

const sqs = new SQSClient({ region: 'us-east-1' });
const QUEUE_URL = 'https://sqs.us-east-1.amazonaws.com/123456/orders';

// PRODUCER
await sqs.send(new SendMessageCommand({
  QueueUrl: QUEUE_URL,
  MessageBody: JSON.stringify({ orderId: 123, action: 'send-email' }),
  MessageGroupId: 'order-123',  // FIFO: ensures ordering per order
  MessageDeduplicationId: 'order-123-email',  // FIFO: prevents duplicates
}));

// CONSUMER (long polling — efficient!)
const { Messages } = await sqs.send(new ReceiveMessageCommand({
  QueueUrl: QUEUE_URL,
  MaxNumberOfMessages: 10,
  WaitTimeSeconds: 20,  // Long polling — cheaper than short polling
}));

for (const msg of Messages || []) {
  const data = JSON.parse(msg.Body);
  await processOrder(data);

  // Delete after successful processing
  await sqs.send(new DeleteMessageCommand({
    QueueUrl: QUEUE_URL,
    ReceiptHandle: msg.ReceiptHandle,
  }));
}
```

---

## Choosing the Right Tool — Decision Matrix

```
START
  │
  "Do I need multiple consumers for the same event?"
  ├── YES → Kafka (event streaming, pub/sub)
  │
  "Do I need to replay / audit past events?"
  ├── YES → Kafka
  │
  "Is it a simple background job (email, resize, export)?"
  ├── YES → BullMQ (if you have Redis) or SQS (if on AWS)
  │
  "Do I need exactly-once processing + ordering?"
  ├── YES → SQS FIFO or Kafka (with idempotent consumer)
  │
  "Am I on AWS and want zero ops?"
  ├── YES → SQS (serverless, no servers to manage)
  │
  Default → BullMQ for Node.js projects (Redis-backed, simple)
```

---

## Interview Scenarios

### "How would you handle sending 10,000 emails after a promotion?"

> "I'd use a **message queue** (BullMQ or SQS). The API immediately queues 10,000 email jobs and returns 202 Accepted. Workers process emails with **concurrency: 10** (to not spam the email provider). I'd set **3 retries with exponential backoff** for transient failures. Failed emails go to a **Dead Letter Queue** for ops review. This way, the API responds in milliseconds and emails trickle out reliably."

### "Design a notification system for Uber (ride created, driver assigned, etc.)"

> "**Kafka**. Each ride state change is an event on a `ride-events` topic. Different consumer groups process independently: the Notification Service sends push notifications, the Analytics Service records metrics, the Billing Service calculates fare, the Safety Service checks patterns. If we add a new service later, it subscribes to the same topic — zero code changes to existing services. Events are retained for 30 days for replay and debugging."

### "What if your queue consumer crashes?"

> "Messages become **visible again** after a visibility timeout (SQS) or are re-delivered (RabbitMQ, BullMQ). This is 'at-least-once delivery' — you might get the same message twice. That's why consumers must be **idempotent** — processing the same message twice produces the same result. I use an idempotency key stored in the DB to detect duplicates."

---

## Key Takeaways

1. **Queues decouple** — producer doesn't wait for consumer, they can scale independently
2. **Queue for tasks** (send email, process payment) — one consumer per message
3. **Kafka for events** (order created, user signed up) — many consumers per event
4. **Always set up DLQ** — failed messages must not vanish
5. **Consumers must be idempotent** — at-least-once delivery means possible duplicates
6. **BullMQ** = best for Node.js (Redis-powered, mature, battle-tested)
7. **SQS** = best for AWS (zero ops, pay per use, scales infinitely)
