window.SwimCoachStorage = (() => {
  const KEY = 'swimcoach-progress-v1';
  const samples = [
    { id: 'demo-body', title: 'Example: a longer body line', note: 'Made-up practice note: ask my teacher to check my head position.', demo: true },
    { id: 'demo-breath', title: 'Example: a calmer breath', note: 'Made-up practice note: watch a breathing lesson with my coach.', demo: true }
  ];
  const defaults = () => ({ level: '', questionsAsked: 0, postureDescription: '', checks: [], completedLessons: [], quizAnswer: '', updatedAt: null });
  function read() {
    try {
      const saved = JSON.parse(localStorage.getItem(KEY));
      return { ...defaults(), ...(saved && typeof saved === 'object' && !Array.isArray(saved) ? saved : {}) };
    } catch { return defaults(); }
  }
  function write(patch) {
    const next = { ...read(), ...patch, updatedAt: new Date().toISOString() };
    try { localStorage.setItem(KEY, JSON.stringify(next)); return { ...next, saved: true }; }
    catch { return { ...next, saved: false }; }
  }
  function addCheck(answer) {
    const checks = [{ title: 'My latest posture check', note: answer, demo: false }, ...read().checks].slice(0, 5);
    return write({ checks });
  }
  function reset() { try { localStorage.removeItem(KEY); return true; } catch { return false; } }
  return { read, write, reset, addCheck, samples };
})();
