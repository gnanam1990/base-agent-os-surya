import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { StrategySchema, YieldOptSchema } from '@surya/core';
import { discoverAll } from '@surya/discovery';
import { optimize, blendedAPR } from '@surya/optimizer';

const app = new Hono();

app.use('*', cors());

// Health check
app.get('/health', (c) => {
  return c.json({ status: 'ok', service: 'surya', version: '0.1.0' });
});

// OpenAPI spec
app.get('/openapi.json', (c) => {
  return c.json({
    openapi: '3.0.0',
    info: {
      title: 'Surya Yield Discovery & Optimization API',
      version: '0.1.0',
      description: 'Autonomous yield strategist on Base',
    },
    servers: [{ url: 'https://surya.base-agent-os.com' }],
    paths: {
      '/api/strategies/preview': {
        post: {
          summary: 'Preview strategy allocations',
          requestBody: {
            content: {
              'application/json': {
                schema: { $ref: '#/components/schemas/Strategy' },
              },
            },
          },
          responses: {
            '200': {
              description: 'Preview allocations',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      allocations: { type: 'array', items: { $ref: '#/components/schemas/Allocation' } },
                      blended_apr_bps: { type: 'number' },
                    },
                  },
                },
              },
            },
          },
        },
      },
      '/api/discover': {
        get: {
          summary: 'Discover yield opportunities',
          parameters: [
            { name: 'min_tvl_usd', in: 'query', schema: { type: 'number' } },
            { name: 'max_risk_score', in: 'query', schema: { type: 'number' } },
            { name: 'venues', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            '200': {
              description: 'Yield opportunities',
              content: {
                'application/json': {
                  schema: { type: 'array', items: { $ref: '#/components/schemas/YieldOpt' } },
                },
              },
            },
          },
        },
      },
    },
    components: {
      schemas: {
        Strategy: {
          type: 'object',
          properties: {
            strategy_id: { type: 'string' },
            user: { type: 'string' },
            total_capital_usd: { type: 'number' },
            risk_tolerance: { type: 'number' },
            target_apr_bps: { type: 'number' },
            max_venues: { type: 'number' },
          },
        },
        Allocation: {
          type: 'object',
          properties: {
            venue: { type: 'string' },
            pool_address: { type: 'string' },
            amount_usd: { type: 'number' },
            expected_apr_bps: { type: 'number' },
          },
        },
        YieldOpt: {
          type: 'object',
          properties: {
            venue: { type: 'string' },
            pool_address: { type: 'string' },
            assets: { type: 'array', items: { type: 'string' } },
            apr_bps: { type: 'number' },
            tvl_usd: { type: 'number' },
            risk_score: { type: 'number' },
            audit_status: { type: 'string' },
          },
        },
      },
    },
  });
});

// Strategy preview (free)
app.post('/api/strategies/preview', async (c) => {
  try {
    const body = await c.req.json();
    const strategy = StrategySchema.parse(body);

    const opts = await discoverAll({
      max_risk_score: strategy.risk_tolerance,
    });

    const allocations = optimize(strategy, opts);
    const blended_apr_bps = blendedAPR(allocations);

    return c.json({
      allocations,
      blended_apr_bps,
      total_allocated_usd: allocations.reduce((s, a) => s + a.amount_usd, 0),
      venues_used: allocations.length,
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

// Strategy confirm ($10 setup)
app.post('/api/strategies/confirm', async (c) => {
  try {
    const body = await c.req.json();
    const strategy = StrategySchema.parse(body);

    // Generate strategy ID
    const strategyId = '0x' + Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    ).join('');

    return c.json({
      strategy_id: strategyId,
      status: 'confirmed',
      message: 'Strategy registered. Auto-rebalance will begin shortly.',
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 400);
  }
});

// Strategy delegate (free)
app.post('/api/strategies/:id/delegate', async (c) => {
  const id = c.req.param('id');
  return c.json({
    strategy_id: id,
    userOp: {
      sender: '0x' + '0'.repeat(40),
      nonce: '0x0',
      callData: '0x',
      signature: '0x',
    },
    message: 'Sign this UserOp to delegate to Safe session key',
  });
});

// Strategy revoke (free)
app.post('/api/strategies/:id/revoke', async (c) => {
  const id = c.req.param('id');
  return c.json({
    strategy_id: id,
    status: 'revoked',
    message: 'Strategy revoked. Auto-rebalance stopped.',
  });
});

// Get strategy (free)
app.get('/api/strategies/:id', async (c) => {
  const id = c.req.param('id');
  return c.json({
    strategy_id: id,
    status: 'active',
    total_capital_usd: 10000,
    current_allocations: [],
    pnl_usd: 0,
    pnl_bps: 0,
    last_rebalance: null,
  });
});

// Discover ($0.50)
app.get('/api/discover', async (c) => {
  try {
    const min_tvl_usd = Number(c.req.query('min_tvl_usd')) || undefined;
    const max_risk_score = Number(c.req.query('max_risk_score')) || undefined;
    const venues = c.req.query('venues')?.split(',') as any[] || undefined;

    const opts = await discoverAll({
      min_tvl_usd,
      max_risk_score,
      venues,
    });

    return c.json({
      opportunities: opts,
      count: opts.length,
      timestamp: Math.floor(Date.now() / 1000),
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

// Discover with backtest ($2.00)
app.get('/api/discover/backtest', async (c) => {
  try {
    const min_tvl_usd = Number(c.req.query('min_tvl_usd')) || undefined;
    const max_risk_score = Number(c.req.query('max_risk_score')) || undefined;

    const opts = await discoverAll({
      min_tvl_usd,
      max_risk_score,
    });

    return c.json({
      opportunities: opts,
      count: opts.length,
      backtest_note: 'Backtest requires allocations. Use /api/strategies/preview first.',
      timestamp: Math.floor(Date.now() / 1000),
    });
  } catch (error: any) {
    return c.json({ error: error.message }, 500);
  }
});

const port = Number(process.env.PORT_API) || 3000;

console.log(`Surya API running on port ${port}`);

export default {
  port,
  fetch: app.fetch,
};
