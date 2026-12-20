import { supabase } from '../../lib/supabase'
import type { FeedItem, FeedAudit, FeedPurchase } from '../../lib/schemas'

function mapFeedItem(row: any): FeedItem {
  return {
    id: row.id, farmId: row.farm_id, name: row.name, category: row.category,
    quantity: Number(row.quantity), unit: row.unit, reorderLevel: Number(row.reorder_level),
    costPerUnit: Number(row.cost_per_unit), lastRestocked: row.last_restocked || undefined,
    createdAt: new Date(row.created_at)
  }
}

function mapFeedAudit(row: any): FeedAudit {
  return {
    id: row.id,
    farmId: row.farm_id,
    date: row.date,
    auditorName: row.auditor_name,
    details: row.details,
    createdAt: new Date(row.created_at)
  }
}

function mapFeedPurchase(row: any): FeedPurchase {
  return {
    id: row.id,
    farmId: row.farm_id,
    feedItemId: row.feed_item_id,
    quantity: Number(row.quantity),
    unitPrice: Number(row.unit_price),
    totalCost: Number(row.total_cost),
    supplier: row.supplier || undefined,
    purchasedOn: row.purchased_on,
    createdAt: new Date(row.created_at)
  }
}

export async function getAllFeed(farmId: string): Promise<FeedItem[]> {
  const { data, error } = await supabase.from('feed_inventory').select('*').eq('farm_id', farmId).order('name', { ascending: true })
  if (error) throw error
  return (data || []).map(mapFeedItem)
}

export async function addFeedItem(item: Omit<FeedItem, 'id' | 'createdAt'>): Promise<FeedItem> {
  const { data, error } = await supabase.from('feed_inventory').insert({
    farm_id: item.farmId, name: item.name, category: item.category,
    quantity: item.quantity, unit: item.unit, reorder_level: item.reorderLevel,
    cost_per_unit: item.costPerUnit, last_restocked: item.lastRestocked || new Date().toISOString().slice(0, 10)
  }).select().single()
  if (error) throw error
  return mapFeedItem(data)
}

// Sets the stock quantity directly. Do NOT use this for restocks: use restockFeed(),
// which also records the price paid. Kept for corrections and any older code that still calls it.
export async function updateFeedQuantity(id: string, newQuantity: number): Promise<void> {
  const { error } = await supabase.from('feed_inventory').update({ quantity: newQuantity, last_restocked: new Date().toISOString().slice(0, 10) }).eq('id', id)
  if (error) throw error
}

export async function deleteFeedItem(id: string): Promise<void> {
  const { error } = await supabase.from('feed_inventory').delete().eq('id', id)
  if (error) throw error
}

export async function logFeedUsage(
  farmId: string, feedItemId: string, cowId: string | null, quantity: number, recordedBy: string, currentStock: number
): Promise<void> {
  const { error: logError } = await supabase.from('feed_consumption').insert({
    farm_id: farmId, feed_item_id: feedItemId, cow_id: cowId,
    date: new Date().toISOString().slice(0, 10), quantity_used: quantity, recorded_by: recordedBy
  })
  if (logError) throw logError

  const newStock = Math.max(0, currentStock - quantity)
  const { error: stockError } = await supabase.from('feed_inventory').update({ quantity: newStock }).eq('id', feedItemId)
  if (stockError) throw stockError
}

export async function getTodayFeedUsage(farmId: string) {
  const today = new Date().toISOString().slice(0, 10)
  const { data, error } = await supabase.from('feed_consumption').select('*').eq('farm_id', farmId).eq('date', today)
  if (error) throw error
  return data || []
}

// --- RESTOCKING AND PRICE HISTORY ---

export interface RestockResult {
  newQuantity: number
  previousUnitPrice: number
  totalCost: number
}

// Adds stock, saves the purchase (with the price paid) and sets the item's current price,
// all in one database step. Requires the restock_feed() function from the SQL setup.
export async function restockFeed(
  feedItemId: string,
  quantity: number,
  unitPrice: number,
  supplier?: string,
  purchasedOn?: string
): Promise<RestockResult> {
  const { data, error } = await supabase.rpc('restock_feed', {
    p_feed_item_id: feedItemId,
    p_quantity: quantity,
    p_unit_price: unitPrice,
    p_supplier: supplier?.trim() || null,
    p_purchased_on: purchasedOn || new Date().toISOString().slice(0, 10)
  })
  if (error) throw error
  const row = Array.isArray(data) ? data[0] : data
  return {
    newQuantity: Number(row.new_quantity),
    previousUnitPrice: Number(row.previous_price),
    totalCost: Number(row.total_paid)
  }
}

// Use this when an Owner/Manager APPROVES a staff restock request.
// The request's total amount and quantity give the price paid per unit.
export async function approveFeedRestock(
  feedItemId: string,
  quantityAdded: number,
  totalAmount: number,
  purchasedOn?: string
): Promise<RestockResult> {
  if (!(quantityAdded > 0)) throw new Error('Quantity must be greater than zero')
  const unitPrice = Math.round((totalAmount / quantityAdded) * 100) / 100
  return restockFeed(feedItemId, quantityAdded, unitPrice, undefined, purchasedOn)
}

export async function getFeedPurchases(farmId: string, feedItemId?: string): Promise<FeedPurchase[]> {
  let query = supabase.from('feed_purchases').select('*').eq('farm_id', farmId)
    .order('purchased_on', { ascending: false })
    .order('created_at', { ascending: false })
  if (feedItemId) query = query.eq('feed_item_id', feedItemId)
  const { data, error } = await query
  if (error) throw error
  return (data || []).map(mapFeedPurchase)
}

// --- AUDIT FUNCTIONS ---
export async function saveFeedAudit(farmId: string, auditorName: string, details: any[]): Promise<void> {
  const { error } = await supabase.from('feed_audits').insert({
    farm_id: farmId,
    date: new Date().toISOString().slice(0, 10),
    auditor_name: auditorName,
    details: details
  })
  if (error) throw error
}

export async function getAllFeedAudits(farmId: string): Promise<FeedAudit[]> {
  const { data, error } = await supabase.from('feed_audits').select('*').eq('farm_id', farmId).order('date', { ascending: false })
  if (error) throw error
  return (data || []).map(mapFeedAudit)
}