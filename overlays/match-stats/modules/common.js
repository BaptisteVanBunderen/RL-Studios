var Stats = (function () {
  function localPlayer(match) {
    if (!match || match.localPlayerId === null) return null
    return (
      match.players.find(function (p) {
        return p.primaryId === match.localPlayerId
      }) || null
    )
  }

  function matchStats(match) {
    var me = localPlayer(match)
    return {
      goals: me ? me.goals : 0,
      assists: me ? me.assists : 0,
      saves: me ? me.saves : 0,
      shots: me ? me.shots : 0,
      demos: me ? me.demos : 0,
      demosTaken: match ? match.demosTaken : 0
    }
  }

  function sessionStats(session) {
    return session.stats
  }

  function accuracy(goals, shots) {
    return shots > 0 ? Math.round((goals / shots) * 100) + '%' : '–'
  }

  function setText(el, value) {
    var text = String(value)
    if (el.textContent === text) return
    el.textContent = text
    el.classList.remove('pop')
    void el.offsetWidth
    el.classList.add('pop')
  }

  return {
    localPlayer: localPlayer,
    matchStats: matchStats,
    sessionStats: sessionStats,
    accuracy: accuracy,
    setText: setText
  }
})()
