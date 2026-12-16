'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { itemReportSchema } from '@/lib/schemas'
import { ITEM_CATEGORIES } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'
import { createItem, listItems, uploadItemPhoto } from '@/lib/services/items'
import { saveMatch } from '@/lib/services/matches'
import { createNotification } from '@/lib/services/notifications'
import { findRuleMatches } from '@/lib/matching/rule-based'
import { authHeaders } from '@/lib/auth/token'
import { getItemById } from '@/lib/services/items'
import type { ItemType } from '@/types'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { Button } from '@/components/ui/button'

export const ItemReportForm = ({ type }: { type: ItemType }) => {
  const { profile } = useAuth()
  const router = useRouter()
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [photo, setPhoto] = useState<File | null>(null)

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!profile) return
    setError('')
    setLoading(true)

    try {
      const form = new FormData(event.currentTarget)
      const raw = {
        type,
        title: String(form.get('title') ?? ''),
        category: String(form.get('category') ?? 'other'),
        description: String(form.get('description') ?? ''),
        color: String(form.get('color') ?? ''),
        location: String(form.get('location') ?? ''),
        dateEvent: String(form.get('dateEvent') ?? ''),
        identifyingMarks: String(form.get('identifyingMarks') ?? ''),
        storageLocation:
          type === 'found' ? String(form.get('storageLocation') ?? '') : null,
        photoUrl: null as string | null,
      }

      const parsed = itemReportSchema.parse(raw)
      let photoUrl: string | null = null
      if (photo) {
        photoUrl = await uploadItemPhoto(profile.uid, photo)
      }

      const itemId = await createItem({
        ...parsed,
        identifyingMarks: parsed.identifyingMarks ?? '',
        storageLocation: parsed.storageLocation ?? null,
        photoUrl,
        reporterId: profile.uid,
        reporterName: profile.name,
      })

      const created = await getItemById(itemId)
      if (created) {
        const candidates = await listItems({
          type: type === 'lost' ? 'found' : 'lost',
        })
        const ruleMatches = findRuleMatches(created, candidates)
        for (const match of ruleMatches.slice(0, 5)) {
          await saveMatch({
            lostItemId: match.lostItemId,
            foundItemId: match.foundItemId,
            score: match.score,
            source: 'rule',
            rationale: match.rationale,
          })
          await createNotification({
            userId: match.candidate.reporterId,
            type: 'match',
            message: `Potential rule-based match found for "${match.candidate.title}".`,
            relatedId: itemId,
            candidateItemId: match.candidate.id,
          })
        }

        try {
          const headers = await authHeaders()
          await fetch('/api/ai/suggest-matches', {
            method: 'POST',
            headers,
            body: JSON.stringify({ itemId }),
          })
        } catch {
          // AI matching is optional when Claude is not configured
        }
      }

      router.push(`/items/${itemId}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit report')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
      <Input name="title" label="Item name" required placeholder="Black backpack" />
      <Select
        name="category"
        label="Category"
        options={ITEM_CATEGORIES.map((c) => ({
          value: c,
          label: c.charAt(0).toUpperCase() + c.slice(1),
        }))}
      />
      <Textarea
        name="description"
        label="Description"
        required
        placeholder="Size, brand, distinctive features visible publicly"
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <Input name="color" label="Color" required placeholder="Black" />
        <Input name="location" label="Location" required placeholder="Library 2nd floor" />
      </div>
      <Input
        name="dateEvent"
        label={type === 'lost' ? 'Date lost' : 'Date found'}
        type="datetime-local"
        required
      />
      <Textarea
        name="identifyingMarks"
        label="Private identifying details (hidden from public listings)"
        placeholder="Contents, serial number, unique marks for verification"
      />
      {type === 'found' ? (
        <Input
          name="storageLocation"
          label="Where is the item stored now?"
          placeholder="Lost & Found Office, Building A"
        />
      ) : null}
      <label className="block space-y-1.5 text-sm font-medium text-campus-ink">
        Photo (optional)
        <input
          type="file"
          accept="image/*"
          className="mt-1 block w-full rounded-lg border border-campus-border bg-campus-mist/40 px-3 py-2.5 text-sm font-normal file:mr-3 file:rounded-md file:border-0 file:bg-campus-teal file:px-3 file:py-1.5 file:text-sm file:font-semibold file:text-white"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
        />
      </label>
      {error ? <p className="text-sm text-red-600">{error}</p> : null}
      <div className="pt-1">
        <Button type="submit" disabled={loading} className="w-full sm:w-auto">
          {loading ? 'Submitting...' : `Submit ${type} report`}
        </Button>
      </div>
    </form>
  )
}
