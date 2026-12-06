import { ItemReportForm } from '@/components/items/item-report-form'
import { PageHeader } from '@/components/ui/page-header'
import { Surface } from '@/components/ui/surface'

export default function NewLostItemPage() {
  return (
    <div className="mx-auto max-w-2xl page-stack">
      <PageHeader
        title="Report a lost item"
        description="Public details help matching. Keep unique marks private for ownership verification."
      />
      <Surface>
        <ItemReportForm type="lost" />
      </Surface>
    </div>
  )
}
