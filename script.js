const API_KEY = 'YOUR_OPENAI_API_KEY'

// ── Navigation ────────────────────────────────────────────────
function showGame(id) {
  document.getElementById('home').classList.add('hidden')
  document.getElementById(id).classList.remove('hidden')
  if (id === 'typing') fetchSentence()
  if (id === 'memory') { memLevel = 'easy'; resetMemBoard() }
  if (id === 'story') resetStory()
  if (id === 'tictactoe') resetTtt()
  if (id === 'riddle') { resetRiddle(); fetchRiddle() }
}

function showHome() {
  document.getElementById('typing').classList.add('hidden')
  document.getElementById('memory').classList.add('hidden')
  document.getElementById('story').classList.add('hidden') 
  document.getElementById('tictactoe').classList.add('hidden')
  document.getElementById('riddle').classList.add('hidden')
  document.getElementById('home').classList.remove('hidden')
  clearInterval(timerInterval)
  clearInterval(memTimer)
}

// ── Typing Game ───────────────────────────────────────────────
const PROMPTS = {
  easy:   (s, prev) => `You are a creative Hinglish sentence generator. Generate ONE new EASY sentence for a typing speed test. Must be completely different from: "${prev}". Rules: simple common Hindi+English mix, funny Indian meme or basic Bollywood line, exactly 8-10 words, easy spellings, no punctuation except period. Random token: ${s}`,
  medium: (s, prev) => `You are a creative Hinglish sentence generator. Generate ONE new MEDIUM sentence for a typing speed test. Must be completely different from: "${prev}". Rules: Hindi+English mix, moderately difficult words, popular Bollywood dialogue or viral meme, exactly 12-14 words, some tricky spellings, no punctuation except period. Random token: ${s}`,
  hard:   (s, prev) => `You are a creative Hinglish sentence generator. Generate ONE new HARD sentence for a typing speed test. Must be completely different from: "${prev}". Rules: Hindi+English mix, complex tongue-twisting words, dramatic Bollywood dialogue or savage meme, exactly 15-18 words, 2-3 long difficult words, no punctuation except period. Random token: ${s}`,
}

let difficulty = 'easy'
let sentence = ''
let startTime = null
let timerInterval = null

function setDifficulty(d) {
  difficulty = d
  document.querySelectorAll('.difficulty-btns .diff-btn').forEach(b => b.classList.remove('active'))
  document.getElementById('btn-' + d).classList.add('active')
  fetchSentence()
}

async function fetchSentence() {
  clearInterval(timerInterval)
  startTime = null
  document.getElementById('type-input').value = ''
  document.getElementById('type-input').disabled = false
  document.getElementById('type-input').focus()
  document.getElementById('result-box').classList.add('hidden')
  document.getElementById('new-btn').classList.remove('hidden')
  document.getElementById('live-speed').classList.add('hidden')
  document.getElementById('live-wpm').textContent = '0'
  document.getElementById('live-time').textContent = '0.0'
  document.getElementById('sentence-box').innerHTML = ''
  document.getElementById('loading-text').classList.remove('hidden')

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: PROMPTS[difficulty](Math.random().toString(36).slice(2), sentence) }],
        max_tokens: 60,
        temperature: 1.2,
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error?.message || 'API error')
    sentence = data.choices[0].message.content.trim()
  } catch (e) {
    console.error('OpenAI error:', e.message)
    sentence = 'Bhai seedha simple sa kaam tha tune toh puri duniya hila di yaar.'
  }

  document.getElementById('loading-text').classList.add('hidden')
  renderSentence('')
}

function renderSentence(input) {
  const box = document.getElementById('sentence-box')
  box.innerHTML = sentence.split('').map((char, i) => {
    let style = 'color:#aaa'
    if (i < input.length) {
      if (input[i] === char) style = 'color:#4ade80'
      else style = 'color:#f87171;background:#f871711a;border-radius:2px'
    }
    return `<span style="${style}">${char === ' ' ? '&nbsp;' : char}</span>`
  }).join('')
}

function handleInput() {
  const input = document.getElementById('type-input').value

  if (!startTime && input.length === 1) {
    startTime = Date.now()
    document.getElementById('live-speed').classList.remove('hidden')
    timerInterval = setInterval(() => {
      const secs = (Date.now() - startTime) / 1000
      const words = document.getElementById('type-input').value.trim().split(/\s+/).filter(Boolean).length
      document.getElementById('live-time').textContent = secs.toFixed(1)
      document.getElementById('live-wpm').textContent = secs > 0 ? Math.round(words / (secs / 60)) : 0
    }, 500)
  }

  renderSentence(input)

  if (input === sentence) {
    clearInterval(timerInterval)
    const elapsed = (Date.now() - startTime) / 1000
    const wpm = Math.round(sentence.split(' ').length / (elapsed / 60))
    const errors = [...input].filter((c, i) => c !== sentence[i]).length
    const accuracy = Math.round(((input.length - errors) / input.length) * 100)
    const score = Math.min(100, Math.round((wpm * 0.6) + (accuracy * 0.4)))
    const grade = score >= 90 ? 'A+' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 50 ? 'D' : 'F'

    document.getElementById('type-input').disabled = true
    document.getElementById('live-speed').classList.add('hidden')
    document.getElementById('new-btn').classList.add('hidden')
    document.getElementById('result-grade').textContent = grade
    document.getElementById('result-score').textContent = `Score: ${score} / 100`
    document.getElementById('r-wpm').textContent = wpm
    document.getElementById('r-time').textContent = elapsed.toFixed(1) + 's'
    document.getElementById('r-acc').textContent = accuracy + '%'
    document.getElementById('r-err').textContent = errors
    document.getElementById('result-box').classList.remove('hidden')
  }
}

// ── Memory Game ───────────────────────────────────────────────
const EMOJIS = ['🐶','🐱','🦊','🐸','🦁','🐯','🐻','🦄','🐙','🦋','🍕','🎸','🚀','🌈','⚡','🎯','🍩','🎃','🤖','🦖','🌸','🧸','🎲','🏆']
const MEM_LEVELS = {
  easy:   { pairs: 6,  cols: 3 },
  medium: { pairs: 8,  cols: 4 },
  hard:   { pairs: 12, cols: 6 },
}

let memLevel = 'easy'
let memCards = [], flipped = [], matched = 0
let memMistakes = 0, memStart = null, memTimer = null, canFlip = true

function setMemLevel(l) {
  memLevel = l
  document.querySelectorAll('.mem-level-btns .diff-btn').forEach(b => b.classList.remove('active'))
  document.getElementById('mbtn-' + l).classList.add('active')
  resetMemBoard()
}

function resetMemBoard() {
  clearInterval(memTimer)
  flipped = []; matched = 0; memMistakes = 0; memStart = null; canFlip = true
  document.getElementById('mem-time').textContent = '0.0'
  document.getElementById('mem-mistakes').textContent = '0'
  document.getElementById('mem-result').classList.add('hidden')
  document.getElementById('mem-start-btn').classList.remove('hidden')
  const { pairs, cols } = MEM_LEVELS[memLevel]
  document.getElementById('mem-pairs').textContent = '0'
  document.getElementById('mem-total').textContent = pairs
  const grid = document.getElementById('card-grid')
  grid.style.gridTemplateColumns = `repeat(${cols}, 75px)`
  grid.innerHTML = ''
}

function startMemory() {
  resetMemBoard()
  document.getElementById('mem-start-btn').classList.add('hidden')
  const { pairs, cols } = MEM_LEVELS[memLevel]
  const pool = EMOJIS.slice(0, pairs)
  memCards = shuffle([...pool, ...pool]).map((emoji, i) => ({ id: i, emoji, flipped: false, matched: false }))
  const grid = document.getElementById('card-grid')
  grid.style.gridTemplateColumns = `repeat(${cols}, 75px)`
  grid.innerHTML = memCards.map(c => `<button class="card" id="mc-${c.id}" onclick="flipCard(${c.id})"></button>`).join('')
  memStart = Date.now()
  memTimer = setInterval(() => {
    document.getElementById('mem-time').textContent = ((Date.now() - memStart) / 1000).toFixed(1)
  }, 100)
}

function shuffle(arr) { return arr.sort(() => Math.random() - 0.5) }

function flipCard(id) {
  if (!canFlip) return
  const card = memCards[id]
  if (card.flipped || card.matched) return
  card.flipped = true
  const el = document.getElementById('mc-' + id)
  el.textContent = card.emoji
  el.classList.add('flipped')
  flipped.push(id)

  if (flipped.length === 2) {
    canFlip = false
    const [a, b] = flipped
    if (memCards[a].emoji === memCards[b].emoji) {
      memCards[a].matched = memCards[b].matched = true
      document.getElementById('mc-' + a).classList.replace('flipped', 'matched')
      document.getElementById('mc-' + b).classList.replace('flipped', 'matched')
      matched++
      document.getElementById('mem-pairs').textContent = matched
      flipped = []; canFlip = true
      if (matched === MEM_LEVELS[memLevel].pairs) endMemory()
    } else {
      memMistakes++
      document.getElementById('mem-mistakes').textContent = memMistakes
      document.getElementById('mc-' + a).classList.add('wrong')
      document.getElementById('mc-' + b).classList.add('wrong')
      setTimeout(() => {
        memCards[a].flipped = memCards[b].flipped = false
        const ea = document.getElementById('mc-' + a)
        const eb = document.getElementById('mc-' + b)
        ea.textContent = ''; ea.classList.remove('flipped', 'wrong')
        eb.textContent = ''; eb.classList.remove('flipped', 'wrong')
        flipped = []; canFlip = true
      }, 900)
    }
  }
}

async function endMemory() {
  clearInterval(memTimer)
  const elapsed = ((Date.now() - memStart) / 1000).toFixed(1)
  const pairs = MEM_LEVELS[memLevel].pairs
  const score = Math.max(0, Math.min(100, Math.round(100 - (memMistakes * 5) - (elapsed / pairs))))
  const grade = score >= 90 ? 'A+' : score >= 80 ? 'A' : score >= 70 ? 'B' : score >= 60 ? 'C' : score >= 50 ? 'D' : 'F'

  document.getElementById('mem-start-btn').classList.add('hidden')
  document.getElementById('mem-result').classList.remove('hidden')
  document.getElementById('mem-grade').textContent = grade
  document.getElementById('mem-score').textContent = `Score: ${score} / 100`
  document.getElementById('mr-time').textContent = elapsed + 's'
  document.getElementById('mr-mistakes').textContent = memMistakes
  document.getElementById('mr-level').textContent = memLevel.charAt(0).toUpperCase() + memLevel.slice(1)
  document.getElementById('mem-ai-loading').classList.remove('hidden')
  document.getElementById('mem-insight').classList.add('hidden')

  try {
    const prompt = `A user completed a card memory matching game. Level: ${memLevel} (${pairs} pairs). Time: ${elapsed}s. Mistakes: ${memMistakes}. Score: ${score}/100.\n\nGive exactly 2 things:\n1. One short sentence about their memory type based on their performance.\n2. One short encouraging improvement tip.\n\nRespond as JSON only: {"insight": "...", "tip": "..."}`
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 120,
        temperature: 0.8,
      }),
    })
    const data = await res.json()
    const json = JSON.parse(data.choices[0].message.content.trim())
    document.getElementById('insight-text').textContent = json.insight
    document.getElementById('tip-text').textContent = json.tip
  } catch (e) {
    console.error('AI insight error:', e.message)
    document.getElementById('insight-text').textContent = 'You have a sharp visual memory — keep it up!'
    document.getElementById('tip-text').textContent = 'Try scanning all cards first before flipping to reduce mistakes.'
  }

  document.getElementById('mem-ai-loading').classList.add('hidden')
  document.getElementById('mem-insight').classList.remove('hidden')
}

// ── Story Game ────────────────────────────────────────────────
const GENRE_LABELS = {
  horror: '👻 Horror', romance: '💕 Romance', comedy: '😂 Comedy', scifi: '🚀 Sci-Fi', mystery: '🔍 Mystery'
}

let storyGenre = 'horror'
let storyHistory = []
let storyTurns = 0

function setGenre(g) {
  storyGenre = g
  document.querySelectorAll('.genre-btns .diff-btn').forEach(b => b.classList.remove('active'))
  document.getElementById('sg-' + g).classList.add('active')
  resetStory()
}

function resetStory() {
  storyHistory = []
  storyTurns = 0
  document.getElementById('story-box').innerHTML = '<p style="color:#64748b">Pick a genre and press "Start Story" to begin...</p>'
  document.getElementById('story-input-area').classList.add('hidden')
  document.getElementById('story-turn-info').classList.add('hidden')
  document.getElementById('story-actions').classList.remove('hidden')
  document.getElementById('story-loading').classList.add('hidden')
  document.getElementById('user-story-input').value = ''
  document.getElementById('user-story-input').placeholder = 'Write your part here...'
}

function appendStoryPara(text, author) {
  const box = document.getElementById('story-box')
  const div = document.createElement('div')
  div.className = 'story-para' + (author === 'user' ? ' user-para' : '')
  const label = author === 'user' ? '✍️ You' : '🤖 AI'
  div.innerHTML = `<span class="turn-label">${label}</span>${text}`
  box.appendChild(div)
  box.scrollTop = box.scrollHeight
}

const GEMINI_KEY = 'YOUR_GEMINI_API_KEY'

async function callAI(messages) {
  try {
    const systemMsg = messages.find(m => m.role === 'system')
    const filtered = messages.filter(m => m.role !== 'system')

    // Gemini needs strictly alternating user/model roles
    // Merge consecutive same-role messages into one
    const merged = []
    for (const m of filtered) {
      const geminiRole = m.role === 'assistant' ? 'model' : 'user'
      if (merged.length && merged[merged.length - 1].role === geminiRole) {
        merged[merged.length - 1].parts[0].text += '\n' + m.content
      } else {
        merged.push({ role: geminiRole, parts: [{ text: m.content }] })
      }
    }

    // Must start with user
    if (!merged.length || merged[0].role !== 'user') {
      merged.unshift({ role: 'user', parts: [{ text: 'Begin the story.' }] })
    }

    const body = { contents: merged }
    if (systemMsg) body.systemInstruction = { parts: [{ text: systemMsg.content }] }

    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_KEY}`,
      { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }
    )
    const data = await res.json()
    if (!res.ok) {
      console.error('Gemini API error:', JSON.stringify(data.error))
      return null
    }
    return data.candidates[0].content.parts[0].text.trim()
  } catch (e) {
    console.error('Gemini fetch error:', e.message)
    return null
  }
}

async function startStory() {
  storyHistory = []
  storyTurns = 0
  document.getElementById('story-box').innerHTML = ''
  document.getElementById('story-actions').classList.add('hidden')
  document.getElementById('story-input-area').classList.add('hidden')
  document.getElementById('story-loading').classList.remove('hidden')

  // System prompt sets the rules
  storyHistory.push({
    role: 'system',
    content: `You are a master storyteller and novelist writing an immersive ${storyGenre} story with the user.

PHASE 1 - SETUP (first message only):
Ask the user for ONE thing only: their main character's name. Nothing else. Keep it short and exciting.

PHASE 2 - STORY (all messages after user gives character name):
IMMEDIATELY start writing the story. Do not ask more questions. Do not wait. Just write.

EVERY response in Phase 2 MUST:
- Write 3-5 rich paragraphs of story with vivid descriptions, atmosphere, tension
- Include natural character dialogue with emotions and personality
- Introduce something NEW: a mystery, conflict, discovery, threat, or revelation
- End with a dramatic moment, cliffhanger, or character speaking — NOT a question to the user
- Advance the plot meaningfully every single time

STRICT RULES:
- NEVER say "What do you want to do?", "What happens next?", "The story continues...", "Something dramatic happens"
- NEVER ask the user questions after Phase 1
- NEVER wait for the user to drive the story — YOU drive it
- NEVER repeat story beats or phrases from previous responses
- NEVER break immersion or mention being an AI
- Keep the ${storyGenre} tone, atmosphere and tension throughout
- Characters must have personality, secrets, fears — show don't tell
- The user's messages are their character's actions/words — weave them naturally into the story and keep going

You are the author. Write boldly. Make every response feel like a page from a bestselling novel.`
  })

  storyHistory.push({ role: 'user', content: `Let's start a ${storyGenre} story together!` })

  const opening = await callAI(storyHistory)
  const openingText = opening || 'Welcome! What is your character\'s name and where does our story begin?'
  storyHistory.push({ role: 'assistant', content: openingText })
  storyTurns++

  document.getElementById('story-loading').classList.add('hidden')
  appendStoryPara(openingText, 'ai')
  document.getElementById('story-turn-info').classList.remove('hidden')
  document.getElementById('story-turns').textContent = storyTurns
  document.getElementById('story-genre-label').textContent = GENRE_LABELS[storyGenre]
  document.getElementById('story-input-area').classList.remove('hidden')
  document.getElementById('user-story-input').placeholder = 'Reply to AI and continue the story...'
  document.getElementById('user-story-input').focus()
}

async function submitUserPart() {
  const input = document.getElementById('user-story-input').value.trim()
  if (!input) return

  document.getElementById('story-input-area').classList.add('hidden')
  storyTurns++
  storyHistory.push({ role: 'user', content: input })
  appendStoryPara(input, 'user')
  document.getElementById('story-turns').textContent = storyTurns
  document.getElementById('user-story-input').value = ''
  document.getElementById('story-loading').classList.remove('hidden')

  const continuation = await callAI(storyHistory)
  const contText = continuation || 'Something dramatic happens... what do you do next?'
  storyHistory.push({ role: 'assistant', content: contText })
  storyTurns++

  document.getElementById('story-loading').classList.add('hidden')
  appendStoryPara(contText, 'ai')
  document.getElementById('story-turns').textContent = storyTurns
  document.getElementById('story-input-area').classList.remove('hidden')
  document.getElementById('user-story-input').placeholder = 'Reply and continue the story...'
  document.getElementById('user-story-input').focus()
}

// ── Tic Tac Toe ───────────────────────────────────────────────
let tttBoard = Array(9).fill(null)
let tttCurrent = 'X'
let tttMode = '2p'
let tttGameOver = false
let tttScores = { X: 0, O: 0, D: 0 }

const WINS = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]]

function setTttMode(m) {
  tttMode = m
  document.querySelectorAll('.ttt-mode-btns .diff-btn').forEach(b => b.classList.remove('active'))
  document.getElementById('ttt-' + m).classList.add('active')
  resetTtt()
}

function resetTtt() {
  tttBoard = Array(9).fill(null)
  tttCurrent = 'X'
  tttGameOver = false
  document.querySelectorAll('.ttt-cell').forEach(c => {
    c.textContent = ''
    c.disabled = false
    c.className = 'ttt-cell'
  })
  document.getElementById('ttt-status').textContent = tttMode === 'ai' ? "Your turn (X)" : "Player X's turn"
  document.getElementById('ttt-status').style.color = '#a78bfa'
  document.getElementById('ttt-msg').textContent = ''
  document.getElementById('ttt-msg').classList.add('hidden')
}

function tttMove(i) {
  if (tttGameOver || tttBoard[i]) return
  placeMarker(i, tttCurrent)
  const winner = checkWinner()
  if (winner) return finishTtt(winner)
  if (tttBoard.every(c => c)) return finishTtt(null)
  tttCurrent = tttCurrent === 'X' ? 'O' : 'X'
  if (tttMode === 'ai' && tttCurrent === 'O') {
    document.getElementById('ttt-status').textContent = '🤖 AI is thinking...'
    document.querySelectorAll('.ttt-cell').forEach(c => c.disabled = true)
    setTimeout(() => {
      const best = aiMove()
      placeMarker(best, 'O')
      document.querySelectorAll('.ttt-cell').forEach((c, idx) => { if (!tttBoard[idx]) c.disabled = false })
      const w = checkWinner()
      if (w) return finishTtt(w)
      if (tttBoard.every(c => c)) return finishTtt(null)
      tttCurrent = 'X'
      document.getElementById('ttt-status').textContent = 'Your turn (X)'
    }, 400)
  } else {
    document.getElementById('ttt-status').textContent = `Player ${tttCurrent}'s turn`
  }
}

function placeMarker(i, mark) {
  tttBoard[i] = mark
  const cell = document.querySelectorAll('.ttt-cell')[i]
  cell.textContent = mark === 'X' ? '✕' : '○'
  cell.classList.add(mark.toLowerCase())
  cell.disabled = true
}

function checkWinner() {
  for (const [a,b,c] of WINS) {
    if (tttBoard[a] && tttBoard[a] === tttBoard[b] && tttBoard[a] === tttBoard[c])
      return { mark: tttBoard[a], line: [a,b,c] }
  }
  return null
}

function finishTtt(winner) {
  tttGameOver = true
  document.querySelectorAll('.ttt-cell').forEach(c => c.disabled = true)
  if (winner) {
    winner.line.forEach(i => document.querySelectorAll('.ttt-cell')[i].classList.add('win'))
    tttScores[winner.mark]++
    const label = tttMode === 'ai' && winner.mark === 'O' ? '🤖 AI wins!' : tttMode === 'ai' && winner.mark === 'X' ? '🎉 You win!' : `🎉 Player ${winner.mark} wins!`
    document.getElementById('ttt-status').textContent = label
    document.getElementById('ttt-status').style.color = winner.mark === 'X' ? '#f87171' : '#4ade80'
    generateTttMessage(winner.mark)
  } else {
    tttScores.D++
    document.getElementById('ttt-status').textContent = "🤝 It's a draw!"
    document.getElementById('ttt-status').style.color = '#94a3b8'
    generateTttMessage(null)
  }
  document.getElementById('score-x').textContent = tttScores.X
  document.getElementById('score-o').textContent = tttScores.O
  document.getElementById('score-d').textContent = tttScores.D
}

async function generateTttMessage(winner) {
  const msgEl = document.getElementById('ttt-msg')
  msgEl.textContent = ''
  msgEl.classList.remove('hidden')
  let prompt
  if (winner === null) {
    prompt = 'Generate one short funny sentence (max 12 words) for a tic tac toe draw. Be witty and fun.'
  } else if (tttMode === 'ai' && winner === 'O') {
    prompt = 'Generate one short funny trash-talk sentence (max 12 words) from an AI that just beat a human at tic tac toe. Be playful.'
  } else if (tttMode === 'ai' && winner === 'X') {
    prompt = 'Generate one short exciting congratulations sentence (max 12 words) for a human who just beat an AI at tic tac toe.'
  } else {
    prompt = `Generate one short exciting congratulations sentence (max 12 words) for Player ${winner} who just won a tic tac toe game.`
  }
  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: prompt }],
        max_tokens: 40,
        temperature: 1.1,
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error()
    msgEl.textContent = data.choices[0].message.content.trim()
  } catch {
    const fallbacks = [
      winner === null ? "Two geniuses, one board, zero winners! 🤯" :
      winner === 'X' ? "X marks the spot — and the victory! 🔥" :
      "O so good, O so victorious! 💚"
    ]
    msgEl.textContent = fallbacks[0]
  }
}

function aiMove() {
  // Try to win
  for (let i = 0; i < 9; i++) {
    if (!tttBoard[i]) {
      tttBoard[i] = 'O'
      if (checkWinner()) { tttBoard[i] = null; return i }
      tttBoard[i] = null
    }
  }
  // Block player
  for (let i = 0; i < 9; i++) {
    if (!tttBoard[i]) {
      tttBoard[i] = 'X'
      if (checkWinner()) { tttBoard[i] = null; return i }
      tttBoard[i] = null
    }
  }
  // Take center
  if (!tttBoard[4]) return 4
  // Take corners
  for (const i of [0,2,6,8]) if (!tttBoard[i]) return i
  // Take any
  return tttBoard.findIndex(c => !c)
}

// ── Riddle Game ───────────────────────────────────────────────
let currentRiddle = ''
let currentAnswer = ''
let riddleDiff = 'easy'
let riddleAnswered = false
let riddleScores = { correct: 0, wrong: 0, revealed: 0 }

function setRiddleDiff(d) {
  riddleDiff = d
  document.querySelectorAll('.riddle-difficulty .diff-btn').forEach(b => b.classList.remove('active'))
  document.getElementById('rd-' + d).classList.add('active')
  fetchRiddle()
}

function resetRiddle() {
  currentRiddle = ''
  currentAnswer = ''
  riddleAnswered = false
  document.getElementById('riddle-box').innerHTML = '<p style="color:#64748b">Press "New Riddle" to begin!</p>'
  document.getElementById('riddle-input').value = ''
  document.getElementById('riddle-result').classList.add('hidden')
  document.getElementById('riddle-result').textContent = ''
}

async function fetchRiddle() {
  riddleAnswered = false
  document.getElementById('riddle-input').value = ''
  document.getElementById('riddle-input').disabled = false
  document.getElementById('riddle-result').classList.add('hidden')
  document.getElementById('riddle-box').innerHTML = ''
  document.getElementById('riddle-loading').classList.remove('hidden')

  const diffPrompts = {
    easy: 'Generate a short, fun and easy riddle suitable for school students. Keep it simple and clever with a one-word or short answer.',
    medium: 'Generate a tricky and fun riddle suitable for teenagers. It should require some thinking with a short answer.',
    hard: 'Generate a challenging and clever riddle suitable for smart students. Make it really tricky but fair with a short answer.'
  }

  try {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${API_KEY}` },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [{ role: 'user', content: `${diffPrompts[riddleDiff]} Respond as JSON only: {"riddle": "...", "answer": "..."}` }],
        max_tokens: 120,
        temperature: 1.1,
      }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error()
    const json = JSON.parse(data.choices[0].message.content.trim())
    currentRiddle = json.riddle
    currentAnswer = json.answer.trim().toLowerCase()
  } catch {
    currentRiddle = "I have cities, but no houses live there. I have mountains, but no trees grow there. I have water, but no fish swim there. What am I?"
    currentAnswer = 'a map'
  }

  document.getElementById('riddle-loading').classList.add('hidden')
  document.getElementById('riddle-box').innerHTML = `<p class="riddle-text">${currentRiddle}</p>`
  document.getElementById('riddle-input').focus()
}

function checkRiddle() {
  if (riddleAnswered) return
  const userAnswer = document.getElementById('riddle-input').value.trim().toLowerCase()
  if (!userAnswer) return
  riddleAnswered = true
  document.getElementById('riddle-input').disabled = true
  const resultEl = document.getElementById('riddle-result')
  resultEl.classList.remove('hidden')

  if (userAnswer === currentAnswer || currentAnswer.includes(userAnswer) || userAnswer.includes(currentAnswer)) {
    riddleScores.correct++
    resultEl.className = 'riddle-result correct'
    resultEl.innerHTML = `🎉 Correct! The answer is <strong>"${currentAnswer}"</strong>`
  } else {
    riddleScores.wrong++
    resultEl.className = 'riddle-result wrong'
    resultEl.innerHTML = `❌ Wrong! Try revealing the answer or get a new riddle.`
  }
  updateRiddleScores()
}

function revealAnswer() {
  if (riddleAnswered) return
  riddleAnswered = true
  riddleScores.revealed++
  document.getElementById('riddle-input').disabled = true
  const resultEl = document.getElementById('riddle-result')
  resultEl.classList.remove('hidden')
  resultEl.className = 'riddle-result revealed'
  resultEl.innerHTML = `🔓 The answer is <strong>"${currentAnswer}"</strong>`
  updateRiddleScores()
}

function updateRiddleScores() {
  document.getElementById('r-correct').textContent = riddleScores.correct
  document.getElementById('r-wrong').textContent = riddleScores.wrong
  document.getElementById('r-revealed').textContent = riddleScores.revealed
}
