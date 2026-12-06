import { clsx, type ClassValue } from 'clsx'

export const cn = (...inputs: ClassValue[]) => clsx(inputs)

export const ITEM_CATEGORIES = [
  'electronics',
  'bags',
  'clothing',
  'documents',
  'keys',
  'accessories',
  'other',
] as const

export const STATUS_LABELS: Record<string, string> = {
  lost: 'Lost',
  found: 'Found',
  matching: 'Matching',
  claim_pending: 'Claim Pending',
  under_verification: 'Under Verification',
  returned: 'Returned',
  unclaimed: 'Unclaimed',
  archived: 'Archived',
  pending: 'Pending',
  approved: 'Approved',
  rejected: 'Rejected',
  suggested: 'Suggested',
  confirmed: 'Confirmed',
  dismissed: 'Dismissed',
}

export const formatDate = (value: string) => {
  try {
    return new Intl.DateTimeFormat('en-US', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value))
  } catch {
    return value
  }
}

export const publicItemFields = <T extends Record<string, unknown>>(item: T) => {
  const rest = { ...item }
  delete rest.identifyingMarks
  return rest
}
