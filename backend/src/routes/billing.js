const express = require('express');
const { body, validationResult } = require('express-validator');
const { query } = require('../database/connection');
const { authenticateToken } = require('../middleware/auth');
const { asyncHandler, createValidationError } = require('../middleware/errorHandler');
const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

const router = express.Router();

// Apply authentication middleware to all routes
router.use(authenticateToken);

// Get user subscription
router.get('/subscription', asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const result = await query(
    `SELECT plan, status, stripe_customer_id, stripe_subscription_id, 
            current_period_start, current_period_end, canceled_at, created_at
     FROM subscriptions 
     WHERE user_id = $1 
     ORDER BY created_at DESC 
     LIMIT 1`,
    [userId]
  );

  const subscription = result.rows[0];

  res.json({
    subscription: subscription ? {
      plan: subscription.plan,
      status: subscription.status,
      currentPeriodStart: subscription.current_period_start,
      currentPeriodEnd: subscription.current_period_end,
      canceledAt: subscription.canceled_at,
      createdAt: subscription.created_at
    } : null
  });
}));

// Create checkout session
router.post('/create-checkout-session', [
  body('plan').isIn(['pro', 'enterprise']).withMessage('Plan inválido'),
  body('successUrl').isURL().withMessage('URL de éxito inválida'),
  body('cancelUrl').isURL().withMessage('URL de cancelación inválida')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const { plan, successUrl, cancelUrl } = req.body;

  // Get user email
  const userResult = await query(
    'SELECT email FROM users WHERE id = $1',
    [userId]
  );

  if (userResult.rows.length === 0) {
    throw createValidationError('Usuario no encontrado');
  }

  const userEmail = userResult.rows[0].email;

  // Get or create Stripe customer
  let customerId = null;
  const existingCustomer = await query(
    'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1 AND stripe_customer_id IS NOT NULL LIMIT 1',
    [userId]
  );

  if (existingCustomer.rows.length > 0) {
    customerId = existingCustomer.rows[0].stripe_customer_id;
  } else {
    const customer = await stripe.customers.create({
      email: userEmail,
      metadata: {
        userId: userId.toString()
      }
    });
    customerId = customer.id;
  }

  // Define pricing based on plan
  const pricing = {
    pro: {
      priceId: process.env.STRIPE_PRICE_ID_PRO || 'price_1OaX2X2X2X2X2X2X2X2X2X2X',
      amount: 2999, // $29.99
      currency: 'usd',
      interval: 'month'
    },
    enterprise: {
      priceId: 'price_enterprise', // You'll need to create this in Stripe
      amount: 9999, // $99.99
      currency: 'usd',
      interval: 'month'
    }
  };

  const selectedPlan = pricing[plan];

  // Create checkout session
  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    payment_method_types: ['card'],
    line_items: [
      {
        price_data: {
          currency: selectedPlan.currency,
          product_data: {
            name: `AI Career Coach - ${plan.toUpperCase()}`,
            description: `Plan ${plan} de AI Career Coach`
          },
          unit_amount: selectedPlan.amount,
          recurring: {
            interval: selectedPlan.interval
          }
        },
        quantity: 1
      }
    ],
    mode: 'subscription',
    success_url: `${successUrl}?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: cancelUrl,
    metadata: {
      userId: userId.toString(),
      plan: plan
    }
  });

  res.json({
    sessionId: session.id,
    url: session.url
  });
}));

// Create portal session
router.post('/create-portal-session', [
  body('returnUrl').isURL().withMessage('URL de retorno inválida')
], asyncHandler(async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    throw createValidationError(errors.array()[0].msg);
  }

  const userId = req.user.id;
  const { returnUrl } = req.body;

  // Get customer ID
  const customerResult = await query(
    'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1 AND stripe_customer_id IS NOT NULL LIMIT 1',
    [userId]
  );

  if (customerResult.rows.length === 0) {
    throw createValidationError('No se encontró suscripción activa');
  }

  const customerId = customerResult.rows[0].stripe_customer_id;

  // Create portal session
  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: returnUrl
  });

  res.json({
    url: session.url
  });
}));

// Handle webhook
router.post('/webhook', express.raw({ type: 'application/json' }), asyncHandler(async (req, res) => {
  const sig = req.headers['stripe-signature'];
  let event;

  try {
    event = stripe.webhooks.constructEvent(req.body, sig, process.env.STRIPE_WEBHOOK_SECRET);
  } catch (err) {
    console.error('Webhook signature verification failed:', err.message);
    return res.status(400).send(`Webhook Error: ${err.message}`);
  }

  // Handle the event
  switch (event.type) {
    case 'checkout.session.completed':
      await handleCheckoutCompleted(event.data.object);
      break;
    case 'customer.subscription.created':
      await handleSubscriptionCreated(event.data.object);
      break;
    case 'customer.subscription.updated':
      await handleSubscriptionUpdated(event.data.object);
      break;
    case 'customer.subscription.deleted':
      await handleSubscriptionDeleted(event.data.object);
      break;
    case 'invoice.payment_succeeded':
      await handlePaymentSucceeded(event.data.object);
      break;
    case 'invoice.payment_failed':
      await handlePaymentFailed(event.data.object);
      break;
    default:
      console.log(`Unhandled event type ${event.type}`);
  }

  res.json({ received: true });
}));

// Cancel subscription
router.post('/cancel-subscription', asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Get subscription
  const subscriptionResult = await query(
    'SELECT stripe_subscription_id FROM subscriptions WHERE user_id = $1 AND status = \'active\' LIMIT 1',
    [userId]
  );

  if (subscriptionResult.rows.length === 0) {
    throw createValidationError('No se encontró suscripción activa');
  }

  const subscriptionId = subscriptionResult.rows[0].stripe_subscription_id;

  // Cancel subscription in Stripe
  await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: true
  });

  // Update local database
  await query(
    `UPDATE subscriptions 
     SET status = 'canceled', canceled_at = NOW()
     WHERE stripe_subscription_id = $1`,
    [subscriptionId]
  );

  res.json({
    message: 'Suscripción cancelada exitosamente al final del período actual'
  });
}));

// Reactivate subscription
router.post('/reactivate-subscription', asyncHandler(async (req, res) => {
  const userId = req.user.id;

  // Get subscription
  const subscriptionResult = await query(
    'SELECT stripe_subscription_id FROM subscriptions WHERE user_id = $1 AND status = \'canceled\' LIMIT 1',
    [userId]
  );

  if (subscriptionResult.rows.length === 0) {
    throw createValidationError('No se encontró suscripción cancelada');
  }

  const subscriptionId = subscriptionResult.rows[0].stripe_subscription_id;

  // Reactivate subscription in Stripe
  await stripe.subscriptions.update(subscriptionId, {
    cancel_at_period_end: false
  });

  // Update local database
  await query(
    `UPDATE subscriptions 
     SET status = 'active', canceled_at = NULL
     WHERE stripe_subscription_id = $1`,
    [subscriptionId]
  );

  res.json({
    message: 'Suscripción reactivada exitosamente'
  });
}));

// Get billing history
router.get('/history', asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { page = 1, limit = 20 } = req.query;
  const offset = (page - 1) * limit;

  // Get customer ID
  const customerResult = await query(
    'SELECT stripe_customer_id FROM subscriptions WHERE user_id = $1 AND stripe_customer_id IS NOT NULL LIMIT 1',
    [userId]
  );

  if (customerResult.rows.length === 0) {
    return res.json({ invoices: [], pagination: { page: 1, limit, total: 0, totalPages: 0 } });
  }

  const customerId = customerResult.rows[0].stripe_customer_id;

  // Get invoices from Stripe
  const invoices = await stripe.invoices.list({
    customer: customerId,
    limit: parseInt(limit),
    starting_after: offset > 0 ? `in_${offset}` : undefined
  });

  const formattedInvoices = invoices.data.map(invoice => ({
    id: invoice.id,
    number: invoice.number,
    amount: invoice.amount_paid,
    currency: invoice.currency,
    status: invoice.status,
    date: new Date(invoice.created * 1000),
    pdf: invoice.invoice_pdf,
    hostedInvoiceUrl: invoice.hosted_invoice_url
  }));

  res.json({
    invoices: formattedInvoices,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: invoices.total_count,
      totalPages: Math.ceil(invoices.total_count / limit)
    }
  });
}));

// Webhook handlers
async function handleCheckoutCompleted(session) {
  const userId = parseInt(session.metadata.userId);
  const plan = session.metadata.plan;

  // Create or update subscription
  await query(
    `INSERT INTO subscriptions (
      user_id, plan, status, stripe_customer_id, stripe_subscription_id,
      current_period_start, current_period_end
    ) VALUES ($1, $2, $3, $4, $5, $6, $7)
    ON CONFLICT (user_id) 
    DO UPDATE SET 
      plan = EXCLUDED.plan,
      status = EXCLUDED.status,
      stripe_customer_id = EXCLUDED.stripe_customer_id,
      stripe_subscription_id = EXCLUDED.stripe_subscription_id,
      current_period_start = EXCLUDED.current_period_start,
      current_period_end = EXCLUDED.current_period_end,
      canceled_at = NULL,
      updated_at = NOW()`,
    [
      userId,
      plan,
      'active',
      session.customer,
      session.subscription,
      new Date(session.subscription.current_period_start * 1000),
      new Date(session.subscription.current_period_end * 1000)
    ]
  );
}

async function handleSubscriptionCreated(subscription) {
  // Handle subscription creation if needed
  console.log('Subscription created:', subscription.id);
}

async function handleSubscriptionUpdated(subscription) {
  // Update subscription in database
  await query(
    `UPDATE subscriptions 
     SET status = $1, current_period_start = $2, current_period_end = $3
     WHERE stripe_subscription_id = $4`,
    [
      subscription.status,
      new Date(subscription.current_period_start * 1000),
      new Date(subscription.current_period_end * 1000),
      subscription.id
    ]
  );
}

async function handleSubscriptionDeleted(subscription) {
  // Mark subscription as canceled
  await query(
    `UPDATE subscriptions 
     SET status = 'canceled', canceled_at = NOW()
     WHERE stripe_subscription_id = $1`,
    [subscription.id]
  );
}

async function handlePaymentSucceeded(invoice) {
  // Handle successful payment
  console.log('Payment succeeded:', invoice.id);
}

async function handlePaymentFailed(invoice) {
  // Handle failed payment
  console.log('Payment failed:', invoice.id);
}

module.exports = router;
