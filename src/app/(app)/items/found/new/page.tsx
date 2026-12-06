import { ItemReportForm } from '@/components/items/item-report-form'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'

export default function NewFoundItemPage() {
  return (
    <div className="mx-auto max-w-2xl page-stack">
      <PageHeader
        title="Report a found item"
        description="Withhold sensitive identifying details from the public description so admins can verify claimants."
      />
      <Surface>
        <ItemReportForm type="found" />
      </Surface>
    </div>
  )
}
