import { Smartphone } from 'lucide-react'
import { accountFor } from '../../config/payment'
import { formatPrice } from '../../lib/format'
import FilePicker from '../common/FilePicker'

const NAME = { easypaisa: 'Easypaisa', nayapay: 'NayaPay' }

/** Shows the account for the chosen method and asks for the payment screenshot. */
export default function EasypaisaProof({ method = 'easypaisa', file, onChange, error, amount }) {
  const account = accountFor(method)
  const name = NAME[method] ?? 'Easypaisa'
  return (
    <div className="space-y-3 rounded-2xl bg-cream p-4">
      <p className="flex items-center gap-2 font-bold">
        <Smartphone className="h-4 w-4 text-crimson" />
        {amount ? `Send ${formatPrice(amount)} to ${name}` : `Send your payment to ${name}`}
      </p>
      <div className="rounded-xl bg-white p-3 text-sm">
        <p>Account name: <b>{account.name}</b></p>
        <p>Number: <b className="font-mono">{account.number}</b></p>
      </div>
      <p className="text-xs text-espresso/70">
        After paying, take a screenshot of the transaction and upload it here. We check it manually and confirm your order.
      </p>
      <FilePicker label="Payment screenshot" files={file ? [file] : []} onChange={(files) => onChange(files[0] ?? null)} max={1} error={error} />
    </div>
  )
}
