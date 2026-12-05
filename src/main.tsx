import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CardArt, HeroArt, Icon, Mark } from './ui/Art'
import { catalog, kinds } from './ui/catalog'
import { Studio } from './ui/Studio'
import type { Kind } from './engine/model'
import './styles.css'
type Theme = 'Light' | 'Dark' | 'System'
function readTheme(): Theme {
  try {
    const s = localStorage.getItem('surreal.theme')
    return s === 'Light' || s === 'Dark' ? s : 'System'
  } catch {
    return 'System'
  }
}
function getRoute() {
  return location.hash.replace(/^#\/?/, '').replace(/\/$/, '')
}
function Header({ guide }: { guide: boolean }) {
  const [theme, setTheme] = useState<Theme>(readTheme)
  useEffect(() => {
    document.documentElement.dataset.theme = theme.toLowerCase()
  }, [theme])
  return (
    <header className="site-header">
      <div className="container masthead">
        <a className="brand" href="#/" aria-label="Surreal Playground home">
          <Mark />
          <span>Surreal Playground</span>
        </a>
        <nav aria-label="Main navigation">
          <a href="#/" aria-current={!guide ? 'page' : undefined}>
            <Icon name="grid" size={16} />
            Game library
          </a>
          <a href="#/guide" aria-current={guide ? 'page' : undefined}>
            <Icon name="book" size={17} />
            Field guide
          </a>
        </nav>
        <label className="theme-control">
          <Icon
            name={
              theme === 'System' ? 'screen' : theme === 'Dark' ? 'moon' : 'sun'
            }
            size={17}
          />
          <select
            aria-label="Color theme"
            value={theme}
            onChange={(e) => {
              const next = e.target.value as Theme
              try {
                localStorage.setItem('surreal.theme', next)
                setTheme(next)
              } catch {
                setTheme('System')
              }
            }}
          >
            {['System', 'Light', 'Dark'].map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <Icon name="down" size={13} />
        </label>
      </div>
    </header>
  )
}
function Home() {
  return (
    <main className="container home">
      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow">
            <span className="green-rule" />
            Combinatorial game theory
          </div>
          <h1>
            Surreal
            <br />
            <em>Playground</em>
          </h1>
          <p>
            Explore Conway’s games of numbers and strategy. Play a match, build
            a position, and uncover the math behind each move.
          </p>
        </div>
        <div className="hero-figure">
          <HeroArt />
        </div>
      </section>
      <section className="library" aria-labelledby="library-title">
        <div className="section-heading">
          <h2 id="library-title">Game library</h2>
          <span className="count">4 games</span>
        </div>
        <div className="cards">
          {kinds.map((kind) => (
            <a key={kind} className={'game-card ' + kind} href={'#/' + kind}>
              <div className="card-picture">
                <CardArt kind={kind} />
              </div>
              <div className="card-content">
                <span className="category">
                  <span className={'type-dot ' + kind} />
                  {catalog[kind].family}
                </span>
                <h3>{catalog[kind].name}</h3>
                <p>{catalog[kind].description}</p>
                <span className="card-play">
                  <Icon name="play" size={14} />
                  Play game
                </span>
              </div>
            </a>
          ))}
        </div>
      </section>
      <a className="guide-link" href="#/guide">
        <span className="guide-icon">
          <Icon name="book" size={20} />
        </span>
        <span>
          <strong>Field guide</strong>
          <span>
            Rules, game values, and the mathematics of a winning move.
          </span>
        </span>
        <span className="guide-open">Open guide</span>
      </a>
    </main>
  )
}
function Guide() {
  return (
    <main className="container guide-page">
      <a href="#/" className="back-link">
        <Icon name="back" size={14} /> Game library
      </a>
      <div className="eyebrow">
        <Icon name="book" size={15} />
        Combinatorial game theory
      </div>
      <h1>Field guide</h1>
      <p className="intro">
        Each turn changes a position into a simpler one. A game’s value tells
        you which player can force a win.
      </p>
      <section className="panel padded">
        <h2>Before your first move</h2>
        <p>
          Players alternate, with every piece visible and no dice or hidden
          information. Under normal play, the player who has no legal move
          loses. The Silver Dollar’s moneybag has its own ending rule.
        </p>
        <p>
          In a partizan game, the two players have different legal moves. In an
          impartial game, both players have the same choices from any given
          position.
        </p>
      </section>
      <div className="guide-games">
        {kinds.map((k) => (
          <section className={'panel guide-game ' + k} key={k}>
            <div className="card-picture">
              <CardArt kind={k} />
            </div>
            <div>
              <span className="category">
                <span className={'type-dot ' + k} />
                {catalog[k].family}
              </span>
              <h2>{catalog[k].name}</h2>
              <p>{catalog[k].rules}</p>
              <p>
                {
                  {
                    'blue-red':
                      'Numbers measure Blue’s advantage. Positive favors Blue, negative favors Red, and zero favors the second player.',
                    green:
                      'Fuse cycles, then work down from the tips to find edge stresses. XOR the ground stresses to get the Nim value.',
                    nim: 'Write the heap sizes in binary and add each column modulo two. A total of zero favors the second player.',
                    silver:
                      'Pair coins from the right and XOR the spaces within each pair. In Standard play, bagging the Dollar loses. In Pocket play, bagging it wins.',
                  }[k]
                }
              </p>
              <a className="text-link" href={'#/' + k}>
                <Icon name="play" size={14} />
                Play game
              </a>
            </div>
          </section>
        ))}
      </div>
      <section className="panel padded">
        <h2>Explore a position</h2>
        <p>
          In Play, open the teaching switches separately to reveal values,
          annotations, winning moves, calculations, or explanations. In Build,
          edit a preset or start with Clear. Save your work on this device or
          export its JSON to share it.
        </p>
      </section>
    </main>
  )
}
function App() {
  const [route, setRoute] = useState(getRoute)
  useEffect(() => {
    const handle = () => {
      setRoute(getRoute())
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handle)
    return () => window.removeEventListener('hashchange', handle)
  }, [])
  const game = kinds.includes(route as Kind) ? (route as Kind) : null,
    guide = route === 'guide'
  useEffect(() => {
    document.title =
      (game ? catalog[game].name + ' · ' : guide ? 'Field guide · ' : '') +
      'Surreal Playground'
  }, [game, guide])
  return (
    <>
      <a
        className="skip"
        href="#content"
        onClick={(e) => {
          e.preventDefault()
          document.querySelector<HTMLElement>('main')?.focus()
        }}
      >
        Skip to content
      </a>
      <Header guide={guide} />
      <div
        id="content"
        ref={(el) => el?.querySelector('main')?.setAttribute('tabindex', '-1')}
      >
        {game ? (
          <Studio key={game} kind={game} />
        ) : guide ? (
          <Guide />
        ) : (
          <Home />
        )}
      </div>
      <footer className="container footer">
        <span>
          <Icon name="branch" size={16} /> Surreal Playground
        </span>
        <span>
          Inspired by Conway’s <i>On Numbers and Games</i>
        </span>
      </footer>
    </>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
