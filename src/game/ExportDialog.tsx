import { Check, Copy, Download } from 'lucide-react'
import { useState } from 'react'
import { Button, Dialog, field } from '../ui/ui'
import { copyText, download } from '../ui/share'

function CopyButton({ text, label }: { text: string; label: string }) {
  const [state, setState] = useState<'idle' | 'done' | 'failed'>('idle')
  return (
    <Button
      className="flex-1"
      onClick={async () => {
        setState((await copyText(text)) ? 'done' : 'failed')
        setTimeout(() => setState('idle'), 2000)
      }}
    >
      {state === 'done' ? <Check size={18} /> : <Copy size={18} />}
      {state === 'done' ? 'Copied' : state === 'failed' ? 'Select it and copy' : label}
    </Button>
  )
}

export function ExportDialog(props: { open: boolean; onClose: () => void; pgn: string; fen: string; fileName: string }) {
  const { open, onClose, pgn, fen, fileName } = props
  return (
    <Dialog open={open} onClose={onClose} title="Save or share" wide>
      <label className="mb-1 block font-semibold" htmlFor="export-pgn">
        Whole game (PGN)
      </label>
      <textarea id="export-pgn" readOnly value={pgn} rows={8} className={`${field} py-2 font-mono text-sm`} />
      <div className="mt-2 mb-5 flex gap-2">
        <CopyButton text={pgn} label="Copy PGN" />
        <Button look="gold" className="flex-1" onClick={() => download(fileName, pgn)}>
          <Download size={18} /> Download
        </Button>
      </div>
      <label className="mb-1 block font-semibold" htmlFor="export-fen">
        Position on the board (FEN)
      </label>
      <input id="export-fen" readOnly value={fen} className={`${field} font-mono text-sm`} />
      <div className="mt-2 flex">
        <CopyButton text={fen} label="Copy FEN" />
      </div>
    </Dialog>
  )
}
