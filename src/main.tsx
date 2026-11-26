import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import {
  Radio,
  Users,
  Archive as ArchiveIcon,
  Settings as Cog,
  Check,
  AlertCircle,
} from 'lucide-react'
import { useWorkspace } from './useWorkspace'
import { Live } from './Live'
import { Teams } from './Teams'
import { Archive } from './Archive'
import { Settings, useWake } from './Settings'
import { Setup } from './Setup'
import { Mark } from './ui'
import './style.css'
function App() {
  const { data, save, error, setError } = useWorkspace(),
    [tab, S] = useState('Live'),
    [settings, Q] = useState(false),
    [setup, N] = useState(false),
    [toast, B] = useState(''),
    [offline, O] = useState('Cache offline in preparazione.')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  const m = data?.matches.find((x) => x.id === data.active)
  const wake = useWake(!!(m?.clock.status === 'running' && data?.settings.wake))
  function notify(msg: string) {
    B(msg)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => B(''), 2200)
  }
  function navigate(to: string) {
    S(to)
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    document.documentElement.dataset.theme = data?.settings.theme ?? 'auto'
  }, [data?.settings.theme])
  useEffect(() => {
    if (location.protocol === 'file:') {
      O('Versione desktop autonoma disponibile offline.')
      return
    }
    if ('serviceWorker' in navigator && import.meta.env.PROD) {
      navigator.serviceWorker
        .register(import.meta.env.BASE_URL + 'sw.js')
        .then(() => navigator.serviceWorker.ready)
        .then(() => O('Pronta per l’uso offline.'))
        .catch(() => O('Cache non disponibile. Riapri online per riprovare.'))
    } else O('Cache offline disponibile nella versione di distribuzione.')
  }, [])
  return (
    <>
      <header className="top">
        <div className="topinner">
          <div className="brand">
            <Mark />
            <span>
              Live Match <b>Tagger</b>
            </span>
          </div>
          <nav aria-label="Navigazione principale">
            {(
              [
                ['Live', Radio],
                ['Squadre', Users],
                ['Archivio', ArchiveIcon],
              ] as const
            ).map(([name, Icon]) => (
              <button
                key={name}
                aria-current={tab === name ? 'page' : undefined}
                className={tab === name ? 'current' : ''}
                onClick={() => navigate(name)}
              >
                <Icon size={17} />
                {name}
              </button>
            ))}
          </nav>
          <button
            className="settingsbutton"
            aria-label="Impostazioni"
            title="Impostazioni"
            onClick={() => Q(true)}
          >
            <Cog size={20} />
          </button>
        </div>
      </header>
      <main>
        {data ? (
          tab === 'Live' ? (
            <Live
              key={m?.id ?? 'empty'}
              m={m}
              settings={data.settings}
              save={save}
              notify={notify}
              setup={() => N(true)}
            />
          ) : tab === 'Squadre' ? (
            <Teams data={data} save={save} notify={notify} />
          ) : (
            <Archive
              data={data}
              save={save}
              notify={notify}
              go={() => navigate('Live')}
            />
          )
        ) : (
          <p role="status">Apertura del database locale…</p>
        )}
      </main>
      {data && setup && (
        <Setup
          data={data}
          save={save}
          close={() => N(false)}
          manage={() => {
            N(false)
            navigate('Squadre')
          }}
          done={() => {
            N(false)
            navigate('Live')
            notify('Partita pronta')
          }}
        />
      )}
      {data && settings && (
        <Settings
          data={data}
          save={save}
          close={() => Q(false)}
          notify={notify}
          wakeMessage={wake}
          offline={offline}
        />
      )}
      {error && (
        <div className="toast bad" role="alert">
          <AlertCircle size={17} />
          {error}
          <button onClick={() => setError('')}>Chiudi</button>
        </div>
      )}
      {toast && !error && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
        </div>
      )}
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
