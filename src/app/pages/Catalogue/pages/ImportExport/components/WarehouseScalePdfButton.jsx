import { DocumentTextIcon } from '@heroicons/react/24/outline'
import { Button } from 'src/_ezs/partials/button'
import { getWarehouseScalePdfLink } from '../warehouseScalePdfLink'

export default function WarehouseScalePdfButton({ other }) {
  const link = getWarehouseScalePdfLink(other)

  if (!link) return null

  return (
    <Button
      type="button"
      aria-label="Mở PDF cân kho"
      title="Mở PDF cân kho"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded border border-gray-300 text-primary transition hover:bg-primarylight focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
      onClick={() => window.top.open(link, '_blank', 'noopener')}
    >
      <DocumentTextIcon className="w-6" aria-hidden="true" />
    </Button>
  )
}
