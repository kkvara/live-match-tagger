import { useAppUpdate } from './useAppUpdate'
import { useEffect, useRef, useState } from 'react'
import { Download, Upload, Smartphone, CheckCircle2 } from 'lucide-react'
import { validateBackup } from './backup'
import { download } from './files'
import type { Data, Settings as Prefs } from './domain'
import { Modal } from './ui'
import type { Save } from './useWorkspace'
export function useWake(enabled: boolean) {
  const [state, set] = useState('')
  useEffect(() => {
    if (!enabled) {
      set('')
      return
    }
    let cancelled = false,
      lock: WakeLockSentinel | undefined
    async function acquire() {
      if (document.visibilityState !== 'visible') return
      if (!navigator.wakeLock) {
        set(
          'Per mantenere lo schermo acceso, regola il blocco automatico del dispositivo.',
        )
        return
      }
      try {
        const next = await navigator.wakeLock.request('screen')
        if (cancelled) {
          await next.release()
          return
        }
        lock = next
        set('Schermo mantenuto acceso durante la diretta.')
      } catch {
        if (!cancelled)
          set(
            'Mantenimento schermo non disponibile. Puoi regolare il blocco automatico del dispositivo.',
          )
      }
    }
    void acquire()
    document.addEventListener('visibilitychange', acquire)
    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', acquire)
      void lock?.release()
    }
  }, [enabled])
  return state
}
export function Settings({
  data,
  save,
  close,
  notify,
  wakeMessage,
  offline,
}: {
  data: Data
  save: Save
  close: () => void
  notify: (text: string) => void
  wakeMessage: string
  offline: string
}) {
  const [offset, O] = useState(String(data.settings.offset)),
    [error, E] = useState(''),
    file = useRef<HTMLInputElement>(null)
  const app = useAppUpdate(save)
  function update<K extends keyof Prefs>(key: K, value: Prefs[K]) {
    return save((d) => {
      d.settings[key] = value
    })
  }
  return (
    <Modal title="Impostazioni" close={() => { if (!app.busy) close() }}>
      {app.supported && (
        <div className="settinggroup">
          <h3>Aggiornamenti</h3>
          <button className="softbtn" disabled={app.busy} onClick={app.run}>
            {app.ready ? 'Aggiorna ora' : 'Cerca aggiornamenti'}
          </button>
          <p role="status" className="hint">
            {app.message || (app.ready
              ? 'Nuova versione disponibile. L’app salverà i dati e si ricaricherà. Il timer continua. Conferma prima eventuali eventi in bozza.'
              : 'Puoi verificare la versione senza interrompere la partita.')}
          </p>
        </div>
      )}
      <div inert={app.busy}>
      <h3>Durante la diretta</h3>
      <form
        className="inlineform"
        onSubmit={async (e) => {
          e.preventDefault()
          if (await update('offset', Number(offset))) notify('Anticipo salvato')
        }}
      >
        <label>
          Anticipo eventi sportivi (secondi)
          <input
            type="number"
            required
            min="0"
            max="3600"
            step="1"
            value={offset}
            onChange={(e) => O(e.target.value)}
          />
        </label>
        <button className="softbtn">Salva</button>
      </form>
      <label>
        Tema
        <select
          value={data.settings.theme}
          onChange={(e) =>
            void update('theme', e.target.value as Prefs['theme'])
          }
        >
          <option value="auto">Automatico</option>
          <option value="light">Chiaro</option>
          <option value="dark">Scuro</option>
        </select>
      </label>
      <label className="toggle">
        <span>Mantieni lo schermo acceso</span>
        <input
          type="checkbox"
          checked={data.settings.wake}
          onChange={(e) => void update('wake', e.target.checked)}
        />
      </label>
      <p className="hint">
        {wakeMessage ||
          (!navigator.wakeLock
            ? 'Su questo dispositivo puoi regolare il blocco automatico nelle impostazioni di sistema.'
            : 'Si attiva mentre il cronometro è in diretta.')}
      </p>
      <label className="toggle">
        <span>Feedback aptico</span>
        <input
          type="checkbox"
          checked={data.settings.haptic}
          onChange={(e) => void update('haptic', e.target.checked)}
        />
      </label>
      {!navigator.vibrate && (
        <p className="hint">Questo browser utilizza il feedback visivo.</p>
      )}
      <div className="settinggroup">
        <h3>Backup dei dati</h3>
        <p className="hint">
          Trasferisci squadre, partite e impostazioni tra dispositivi.
        </p>
        <div className="twobtn">
          <button
            className="softbtn"
            onClick={() =>
              download(
                'live-match-tagger-' +
                  new Date().toISOString().slice(0, 10) +
                  '.json',
                JSON.stringify(data, null, 2),
                'application/json',
              )
            }
          >
            <Download />
            Esporta JSON
          </button>
          <button className="softbtn" onClick={() => file.current?.click()}>
            <Upload />
            Importa JSON
          </button>
        </div>
        <input
          hidden
          ref={file}
          type="file"
          aria-label="Backup JSON"
          accept=".json,application/json"
          onChange={async (e) => {
            const input = e.currentTarget,
              f = input.files?.[0]
            input.value = ''
            if (!f) return
            try {
              const imported = validateBackup(JSON.parse(await f.text()))
              if (
                !confirm(
                  'Sostituire tutti i dati locali con questo backup? Contiene ' +
                    imported.teams.length +
                    ' squadre e ' +
                    imported.matches.length +
                    ' partite.',
                )
              )
                return
              if (await save((d) => Object.assign(d, { leagues: [] }, imported))) {
                O(String(imported.settings.offset))
                E('')
                notify('Backup importato')
              }
            } catch (err) {
              E(
                err instanceof SyntaxError
                  ? 'File JSON non leggibile.'
                  : (err as Error).message,
              )
            }
          }}
        />
        {error && (
          <p role="alert" className="error">
            {error}
          </p>
        )}
      </div>
      <div className="settinggroup">
        <h3>
          <Smartphone size={17} />
          Installazione
        </h3>
        <p>
          <strong>iPhone</strong> · Apri l’indirizzo HTTPS in Safari, tocca
          Condividi e poi Aggiungi alla schermata Home. Se disponibile, attiva
          «Apri come app web».
        </p>
        <p>
          <strong>Android</strong> · Apri l’indirizzo in Chrome, scegli il menu
          ⋮ e poi Installa app o Aggiungi alla schermata Home.
        </p>
        <p className="subline">
          <CheckCircle2 size={16} />
          {offline}
        </p>
      </div>
      </div>
    </Modal>
  )
}
