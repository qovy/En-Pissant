import '@fontsource-variable/figtree'
import { StrictMode, useLayoutEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from './App'
import './index.css'
import { dropImages, loadImages, useImages } from './look/images'
import { getCloset, getLook, unusedPictures, updateCloset, useLook } from './look/look'
import { applyLook } from './look/paint'
import { unlockAudio } from './sound/sound'
import { fillScreen } from './ui/screen'

/** Keeps the colours of the page in step with the chosen style. */
function Styled() {
  const look = useLook()
  const images = useImages()
  useLayoutEffect(() => applyLook(look), [look, images])
  return <App />
}

unlockAudio()
fillScreen()
applyLook(getLook())
const { sets, pictures } = getCloset()
const unused = unusedPictures(getCloset())
if (unused.length) {
  updateCloset((c) => ({ ...c, pictures: c.pictures.filter((p) => !unused.includes(p.id)) }))
  void loadImages().then(() => unused.forEach((id) => void dropImages(id)))
}
// People with pictures of their own should not see other ones first. A slow database must not hold up the app, though.
const ready = sets.length || pictures.length ? Promise.race([loadImages(), new Promise((done) => setTimeout(done, 1500))]) : Promise.resolve()
void ready.then(() =>
  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <Styled />
    </StrictMode>,
  ),
)
