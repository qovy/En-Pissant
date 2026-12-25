import { Download, Upload } from 'lucide-react'
import { useState } from 'react'
import { session } from '../game/session'
import { checker } from '../report/checker'
import { makeBackup, readBackup, restoreBackup, type Backup } from '../storage/backup'
import { saveFile } from '../storage/saveFile'
import { Button, Dialog } from '../ui/ui'

export function BackupCard() {
  const [say, setSay] = useState<string | null>(null)
  const [found, setFound] = useState<Backup | null>(null)
  const store = async () => {
    session.saveNow()
    const day = new Date()
    const name = `en-pissant-${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}.json`
    setSay((await saveFile(name, await makeBackup())) ? 'Keep that file somewhere safe.' : 'No file was saved.')
  }
  const restore = async () => {
    checker.stop()
    session.forget()
    if (await restoreBackup(found!)) return location.reload()
    setFound(null)
    setSay('There is not enough room for that backup on this device. Nothing was changed.')
  }
  return (
    <div className="space-y-3 py-3">
      <p>Everything lives on this device only. Save it to a file as a backup, or to move to another phone or computer.</p>
      <div className="grid grid-cols-2 gap-2">
        <Button onClick={() => void store()}>
          <Download size={18} /> Back up
        </Button>
        <label className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-raised px-4 font-semibold hover:bg-line has-focus-visible:outline-3 has-focus-visible:outline-gold-lit">
          <Upload size={18} /> Restore
          <input
            type="file"
            aria-label="Restore a backup"
            accept=".json,application/json"
            className="sr-only"
            onChange={async (e) => {
              const file = e.target.files?.[0]
              e.target.value = ''
              if (!file) return
              const b = readBackup(await file.text())
              setSay(b ? null : 'That file is not an En Pissant backup.')
              setFound(b)
            }}
          />
        </label>
      </div>
      {say && <p role="status">{say}</p>}
      <Dialog open={!!found} title="Restore this backup?" onClose={() => setFound(null)}>
        <p className="mb-4">
          It was made on {found && new Date(found.savedAt).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })}. It takes the place of the games, progress, styles and settings that are here now.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={() => setFound(null)}>Cancel</Button>
          <Button look="danger" onClick={() => void restore()}>
            Replace
          </Button>
        </div>
      </Dialog>
    </div>
  )
}
