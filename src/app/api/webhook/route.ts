import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getStripe } from '@/lib/stripe'
import type Stripe from 'stripe'

export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature header' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = getStripe().webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch {
    return NextResponse.json({ error: 'Webhook signature verification failed' }, { status: 400 })
  }

  if (event.type === 'checkout.session.completed') {
    const session: Stripe.Checkout.Session = event.data.object
    if (session.payment_status !== 'paid') {
      return NextResponse.json({ received: true })
    }

    const { product_id, buyer_id } = session.metadata ?? {}
    if (product_id && buyer_id && session.amount_total !== null && session.currency === 'usd') {
      const supabaseAdmin = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.SUPABASE_SERVICE_ROLE_KEY!
      )
      const { data: purchase, error } = await supabaseAdmin.from('purchases').upsert({
        buyer_id,
        product_id,
        stripe_session_id: session.id,
        amount_paid: session.amount_total / 100,
      }, { onConflict: 'stripe_session_id', ignoreDuplicates: true }).select('id').maybeSingle()

      if (error) {
        console.error('Could not record paid checkout', error.code)
        return NextResponse.json({ error: 'Could not record purchase' }, { status: 500 })
      }
      if (purchase) {
        await supabaseAdmin.rpc('increment_downloads', { product_id })
      }
    }
  }

  return NextResponse.json({ received: true })
}
