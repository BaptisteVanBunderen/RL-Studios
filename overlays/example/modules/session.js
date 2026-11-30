function byId(id) {
  return document.getElementById(id)
}

RLStudio.on('settings', function (settings) {
  var root = document.documentElement
  root.style.setProperty('--win-color', settings.winColor)
  root.style.setProperty('--bg-opacity', String(settings.bgOpacity))
  byId('score').hidden = !settings.showScore
})

RLStudio.on('session', function (session) {
  byId('wins').textContent = session.wins
  byId('losses').textContent = session.losses
  byId('streak').textContent = (session.streak > 0 ? '+' : '') + session.streak
})

RLStudio.on('match', function (match) {
  var score = byId('score')
  if (!match || match.teams.length < 2) {
    score.textContent = ''
    return
  }
  var mine = match.teams.find(function (t) {
    return t.teamNum === match.myTeamNum
  })
  var theirs = match.teams.find(function (t) {
    return t.teamNum !== match.myTeamNum
  })
  var a = mine || match.teams[0]
  var b = theirs || match.teams[1]
  score.textContent = a.score + ' – ' + b.score
})

RLStudio.on('connection', function (connection) {
  byId('link').className = 'dot' + (connection.status === 'connected' ? ' connected' : '')
})
