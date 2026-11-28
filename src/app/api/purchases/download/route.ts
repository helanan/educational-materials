import { createClient as createAdminClient } from '@supabase/supabase-js'
import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  const purchaseId = request.nextUrl.searchParams.get('purchaseId')
  if (!purchaseId) {
    return NextResponse.json({ error: 'Purchase is required.' }, { status: 400 })
  }

  const supabase = createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to download.' }, { status: 401 })
  }

  const { data: purchase, error: purchaseError } = await supabase
    .from('purchases')
    .select('product_id')
    .eq('id', purchaseId)
    .eq('buyer_id', user.id)
    .maybeSingle()
  if (purchaseError || !purchase?.product_id) {
    return NextResponse.json({ error: 'Purchase not found.' }, { status: 404 })
  }

  const admin = createAdminClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
  const { data: product } = await admin
    .from('products')
    .select('file_url, seller_id')
    .eq('id', purchase.product_id)
    .maybeSingle()
  const filePath = product?.file_url
  const segments = filePath?.split('/')
  if (!product || !filePath || segments?.length !== 3 ||
      segments[0] !== 'files' || segments[1] !== product.seller_id ||
      !/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/.test(segments[2])) {
    return NextResponse.json({ error: 'File not found.' }, { status: 404 })
  }

  const { data, error } = await admin.storage
    .from('materials')
    .createSignedUrl(filePath, 60, { download: true })
  if (error || !data?.signedUrl) {
    return NextResponse.json({ error: 'File could not be downloaded.' }, { status: 502 })
  }

  return NextResponse.json({ url: data.signedUrl }, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}
