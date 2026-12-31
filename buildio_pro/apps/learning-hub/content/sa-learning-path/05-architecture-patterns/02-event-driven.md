# Event-Driven Architecture

> **Interview one-liner**: "Instead of services calling each other directly, they publish events. Other services react to those events. This decouples who does the work from who triggers it."

---

## Synchronous vs Event-Driven (The Core Shift)

```
SYNCHRONOUS (request-response):
  Order Service → calls → Inventory Service → calls → Email Service → calls → Analytics
  If Email Service is down → Order fails! Everything is coupled.

EVENT-DRIVEN:
  Order Service publishes: "OrderCreated"
     ├── Inventory Service listens → reduces stock
     ├── Email Service listens → sends confirmation
     └── Analytics Service listens → records metrics
  If Email Service is down → Order still succeeds. Email retries later.
```

**The key insight**: The Order Service doesn't know or care WHO listens. It just says "this happened."

---

## Three Event-Driven Patterns

### 1. Event Notification — "Something happened, no details"

```javascript
// Lightweight event — just a pointer
{
  eventType: 'ORDER_CREATED',
  orderId: 'ord_123',
  timestamp: '2024-01-15T10:30:00Z'
}
// Consumer must call back to Order Service to get full details
```

**Pros**: Small events, loose coupling.

**Cons**: Consumers need to call back for details (chattier).

### 2. Event-Carried State Transfer — "Something happened, here's everything you need"

```javascript
// Fat event — contains all data
{
  eventType: 'ORDER_CREATED',
  orderId: 'ord_123',
  userId: 'usr_456',
  userEmail: 'alice@example.com',
  items: [{ productId: 'prod_1', name: 'Laptop', price: 999, qty: 1 }],
  total: 999,
  shippingAddress: { street: '123 Main', city: 'Austin', zip: '78701' },
  timestamp: '2024-01-15T10:30:00Z'
}
// Consumer has everything — no callback needed
```

**Pros**: No callbacks, consumers are fully independent.

**Cons**: Larger events, data duplication across services.

**Interview line**: "I prefer event-carried state transfer for microservices because it makes each consumer self-sufficient. They don't need to call back to the source, which means less coupling and better resilience."

### 3. Event Sourcing — covered in the next file (CQRS)

---

## Choreography vs Orchestration

### Choreography — "Everyone knows the dance"

```
Each service reacts to events independently. No central controller.

OrderCreated event →
  Inventory Service: "I see OrderCreated, I'll reduce stock"
  Payment Service: "I see OrderCreated, I'll charge the card"
  Email Service: "I see OrderCreated, I'll send confirmation"

PaymentFailed event →
  Inventory Service: "I see PaymentFailed, I'll restore stock"
  Email Service: "I see PaymentFailed, I'll send failure notice"
```

```javascript
// Each service independently subscribes and reacts
// Inventory Service
consumer.on('ORDER_CREATED', async (event) => {
  await reduceStock(event.items);
  await publish('STOCK_REDUCED', { orderId: event.orderId });
});

consumer.on('PAYMENT_FAILED', async (event) => {
  await restoreStock(event.items);  // Compensating action
  await publish('STOCK_RESTORED', { orderId: event.orderId });
});
```

**Pros**: Simple, no single point of failure, services are independent.

**Cons**: Hard to track the overall flow. "What's the order status?" requires checking all services.

### Orchestration — "A conductor tells everyone what to do"

```
Central orchestrator (saga) controls the flow step by step.

Order Saga:
  1. Orchestrator → Inventory: "Reserve stock"
  2. Inventory → Orchestrator: "Stock reserved"
  3. Orchestrator → Payment: "Charge card"
  4. Payment → Orchestrator: "Payment successful"
  5. Orchestrator → Email: "Send confirmation"
  6. Orchestrator: mark order as CONFIRMED

If step 3 fails:
  Orchestrator → Inventory: "Release reserved stock" (compensate)
  Orchestrator: mark order as FAILED
```

```javascript
// Saga orchestrator — central control
class OrderSaga {
  async execute(orderData) {
    const steps = [];

    try {
      // Step 1: Reserve inventory
      const reservation = await inventoryService.reserve(orderData.items);
      steps.push({ service: 'inventory', action: 'reserve', id: reservation.id });

      // Step 2: Charge payment
      const payment = await paymentService.charge(orderData.total, orderData.paymentMethod);
      steps.push({ service: 'payment', action: 'charge', id: payment.id });

      // Step 3: Send notification
      await emailService.sendConfirmation(orderData);

      return { status: 'confirmed' };

    } catch (err) {
      // COMPENSATE: undo steps in reverse order
      for (const step of steps.reverse()) {
        try {
          await this.compensate(step);
        } catch (compensateErr) {
          console.error(`Compensation failed for ${step.service}:`, compensateErr);
          // Log to DLQ for manual intervention
        }
      }
      return { status: 'failed', error: err.message };
    }
  }

  async compensate(step) {
    switch (`${step.service}:${step.action}`) {
      case 'inventory:reserve':
        await inventoryService.releaseReservation(step.id);
        break;
      case 'payment:charge':
        await paymentService.refund(step.id);
        break;
    }
  }
}
```

**Pros**: Easy to understand the flow, easy to add new steps, clear error handling.

**Cons**: Central point of failure (orchestrator), more coupling.

### When to Use Which

| Scenario | Choreography | Orchestration |
| --- | --- | --- |
| Simple flows (2-3 services) | ✅ | Overkill |
| Complex flows (5+ steps) | Hard to follow | ✅ |
| Need clear transaction boundaries | Hard | ✅ (saga) |
| Want maximum decoupling | ✅ | Less decoupled |
| Need to see overall progress | Hard | ✅ Easy |

---

## Eventual Consistency — The Tradeoff You Accept

```
STRONG CONSISTENCY (SQL transaction):
  UPDATE accounts SET balance = balance - 100 WHERE id = 1;
  UPDATE accounts SET balance = balance + 100 WHERE id = 2;
  COMMIT;
  → Both see correct balance IMMEDIATELY

EVENTUAL CONSISTENCY (event-driven):
  Order placed → event published → Inventory updates → (100ms later) → Email sent
  → For a brief moment, order exists but email hasn't sent yet
  → Eventually (within seconds), all services catch up
```

**Interview explanation**: "In event-driven systems, services are eventually consistent. After an order is placed, it might take 100ms for the inventory to update and 2s for the email to send. The system is correct *eventually*, not *immediately*. For most use cases, this is perfectly fine — users don't notice a 100ms delay."

### When Eventual Consistency Breaks Down

```
❌ Bank transfer: "I transferred money, but the recipient doesn't see it for 5 seconds"
   → Use ACID transaction (strong consistency)

✅ Social media feed: "I posted, but my followers see it 2 seconds later"
   → Eventual consistency is fine

✅ E-commerce inventory: "I bought an item, stock count updates 1 second later"
   → Eventual consistency is OK (with reservation pattern for the purchase itself)
```

---

## Building Event-Driven in Node.js

### In-Process Event Bus (Monolith)

```javascript
// EventEmitter — simplest event-driven pattern
const EventEmitter = require('events');
const eventBus = new EventEmitter();

// Register handlers (at startup)
eventBus.on('order:created', async (order) => {
  await updateInventory(order.items);
});

eventBus.on('order:created', async (order) => {
  await sendConfirmationEmail(order);
});

eventBus.on('order:created', async (order) => {
  await recordAnalytics('order_placed', order.total);
});

// Emit event (in order route)
app.post('/orders', async (req, res) => {
  const order = await createOrder(req.body);

  // Fire all handlers — non-blocking
  eventBus.emit('order:created', order);

  res.status(201).json(order);
});
```

**Limitation**: In-process only. If the process crashes mid-handling, events are lost. No persistence.

### Distributed Event Bus (Microservices — with Redis Streams)

```javascript
const Redis = require('ioredis');
const redis = new Redis();

// PRODUCER: publish event to a Redis Stream
async function publishEvent(stream, event) {
  await redis.xadd(stream, '*',
    'type', event.type,
    'data', JSON.stringify(event.data),
    'timestamp', new Date().toISOString()
  );
}

// Usage
await publishEvent('order-events', {
  type: 'ORDER_CREATED',
  data: { orderId: 'ord_123', total: 999 }
});

// CONSUMER: read events from stream (with consumer group)
async function startConsumer(stream, group, consumer) {
  // Create consumer group if not exists
  try {
    await redis.xgroup('CREATE', stream, group, '0', 'MKSTREAM');
  } catch (err) {
    // Group already exists — that's fine
  }

  while (true) {
    const results = await redis.xreadgroup(
      'GROUP', group, consumer,
      'BLOCK', 5000,        // Wait up to 5s for new messages
      'COUNT', 10,           // Process 10 at a time
      'STREAMS', stream, '>'  // Only new messages
    );

    if (!results) continue;

    for (const [, messages] of results) {
      for (const [id, fields] of messages) {
        const event = {
          type: fields[1],   // field pairs: [key, value, key, value]
          data: JSON.parse(fields[3]),
        };

        try {
          await handleEvent(event);
          await redis.xack(stream, group, id);  // Acknowledge
        } catch (err) {
          console.error(`Failed to process ${id}:`, err.message);
          // Message will be re-delivered to another consumer
        }
      }
    }
  }
}
```

---

## Interview Scenarios

### "Design a food delivery system"

> "Event-driven with **choreography** for simple flows and **orchestration** for the order saga. When a user places an order: publish `OrderCreated`. The Restaurant Service listens → accepts/rejects. If accepted, publish `OrderAccepted`. The Driver Matching Service listens → finds a driver. The Payment Service listens → charges the user. Each state transition is an event. For the critical order→payment→delivery flow, I'd use an **orchestrated saga** with compensation (refund if restaurant cancels)."

### "How do you handle a failed event?"

> "Three layers: 1) **Retry** with exponential backoff — transient failures resolve themselves. 2) **Dead Letter Queue** — after N retries, park the failed event for manual review. 3) **Idempotent consumers** — if the same event is delivered twice, the result is the same. I'd also monitor DLQ depth and alert if it grows."

---

## Key Takeaways

1. **Events decouple services** — publisher doesn't know or care who listens
2. **Choreography** for simple flows (2-3 services), **orchestration** for complex (5+)
3. **Eventual consistency** is the tradeoff — most systems can tolerate seconds of delay
4. **Fat events** (event-carried state transfer) reduce inter-service calls
5. **Idempotent consumers** are non-negotiable — events may be delivered more than once
6. **DLQ for failed events** — never silently drop failed work
