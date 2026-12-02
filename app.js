(() => {
  const $ = id => document.getElementById(id);
  const store = window.SwimCoachStorage;
  const levels = { new: 'New swimmer', learning: 'Learning strokes', training: 'Training swimmer' };
  const lessons = [
    { id: 'body', title: 'Find a balanced body line', author: 'GoSwim', video: 'Efo9dqpb1uE', tag: 'BODY POSITION', idea: 'Watch how the swimmer keeps a long body line. Ask your coach which part to notice. Watch only if you are new; drills need your teacher.', color: 'blue' },
    { id: 'breathing', title: 'Understand the breathing turn', author: 'Swim England', video: '1I-SgzJNtCQ', tag: 'BREATHING', idea: 'Notice the head turning to the side. Ask your teacher to explain breathing at your level. Never try breath-holding challenges.', color: 'coral' },
    { id: 'balance', title: 'See balance in motion', author: 'GoSwim', video: '6R_QYNGCtDA', tag: 'COACH-LED LEARNING', idea: 'Watch with your coach and choose just one idea to discuss. These drills are for swimmers whose coach says they are ready.', color: 'teal' }
  ];
  let stream = null;
  let cameraAttempt = 0;
  let imageData = null;
  let busy = false;
  let photoAttempt = 0;
  let activeLesson = null;

  function saved(result) {
    $('saveStatus').textContent = result.saved ? 'Saved on this computer' : 'Saving is unavailable in this browser';
    renderProgress();
  }
  function addNote(container, title, note, demo) {
    const card = document.createElement('article'); card.className = 'note-card';
    const heading = document.createElement('h3'); heading.textContent = title;
    const text = document.createElement('p'); text.textContent = note;
    if (demo) { const label = document.createElement('span'); label.className = 'tag'; label.textContent = 'MADE-UP EXAMPLE'; card.append(label); }
    card.append(heading, text); container.append(card);
  }
  function renderProgress() {
    const current = store.read();
    $('levelResult').textContent = current.level ? `Your level: ${levels[current.level] || 'Choose again'}. AI answers will use this starting point. Your teacher can help check it.` : 'Choose your level in the posture check so AI can fit its answer to you.';
    $('progressSummary').textContent = `${current.completedLessons.length} of 3 lessons marked watched · ${current.questionsAsked} AI answers received`;
    $('savedChecks').replaceChildren();
    if (!current.checks.length) addNote($('savedChecks'), 'Your next idea belongs here', 'Complete a posture check to save its answer. Photos are not saved.', false);
    current.checks.forEach(check => addNote($('savedChecks'), check.title, check.note, false));
    document.querySelectorAll('[data-lesson]').forEach(button => {
      const lesson = lessons.find(item => item.id === button.dataset.lesson);
      button.textContent = current.completedLessons.includes(lesson.id) ? 'Watch again · completed' : 'Watch video';
    });
  }
  function showQuiz(value) {
    $('quizResult').textContent = value === 'coach' ? 'Yes! Learn with a coach or responsible adult nearby. Stop and tell them if anything hurts.' : value ? 'Try again: ask a coach or responsible adult to help. Never practice alone or ignore pain.' : 'Pick one answer. This is a learning check, not a swimming test.';
  }
  const initial = store.read();
  $('swimmerLevel').value = initial.level;
  $('reflection').value = initial.postureDescription;
  $('swimmerLevel').addEventListener('change', event => saved(store.write({ level: event.target.value })));
  $('reflection').addEventListener('input', event => saved(store.write({ postureDescription: event.target.value })));
  document.querySelectorAll('[name="safetyQuiz"]').forEach(input => {
    input.checked = input.value === initial.quizAnswer;
    input.addEventListener('change', () => { showQuiz(input.value); saved(store.write({ quizAnswer: input.value })); });
  });
  showQuiz(initial.quizAnswer);
  store.samples.forEach(note => addNote($('sampleNotes'), note.title, note.note, true));

  function stopCamera() {
    cameraAttempt++;
    if (stream) stream.getTracks().forEach(track => track.stop());
    stream = null; $('cameraPreview').srcObject = null; $('cameraPreview').hidden = true;
    $('capturePhoto').hidden = true; $('stopCamera').hidden = true;
    $('cameraPlaceholder').hidden = !!imageData;
  }
  function setPhoto(data, message) {
    stopCamera(); imageData = data;
    $('photoPreview').src = data; $('photoPreview').hidden = false;
    $('cameraPlaceholder').hidden = true; $('removePhoto').hidden = false;
    $('imageConsent').checked = false; $('postureThought').checked = false;
    $('postureAnswerBox').hidden = true; $('postureStatus').textContent = '';
    $('cameraStatus').textContent = message;
  }
  function clearPhoto() {
    photoAttempt++; stopCamera(); imageData = null;
    $('photoPreview').removeAttribute('src'); $('photoPreview').hidden = true;
    $('cameraPlaceholder').hidden = false; $('removePhoto').hidden = true;
    $('imageConsent').checked = false; $('photoUpload').value = '';
    $('cameraStatus').textContent = 'Photo removed. Camera is off.';
  }
  function resizeImage(image) {
    const canvas = document.createElement('canvas');
    const width = image.naturalWidth || image.videoWidth;
    const height = image.naturalHeight || image.videoHeight;
    if (!width || !height) throw new Error('The photo is not ready yet. Please try again.');
    const scale = Math.min(1, 1200 / Math.max(width, height));
    canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
    const context = canvas.getContext('2d');
    context.fillStyle = '#ffffff'; context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.82);
  }
  function loadImage(url) {
    return new Promise((resolve, reject) => {
      const image = new Image(); image.onload = () => resolve(image);
      image.onerror = () => reject(new Error('That photo could not be opened. Try a JPEG, PNG, or WebP photo.'));
      image.src = url;
    });
  }
  $('startCamera').addEventListener('click', async () => {
    clearPhoto(); const attempt = ++cameraAttempt;
    if (!navigator.mediaDevices?.getUserMedia) { $('cameraStatus').textContent = 'Camera is unavailable here. Choose a photo or try the example drawing.'; return; }
    $('startCamera').disabled = true; $('cameraStatus').textContent = 'Waiting for camera permission. You can choose a photo instead.';
    try {
      const next = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
      if (attempt !== cameraAttempt) { next.getTracks().forEach(track => track.stop()); return; }
      stream = next; $('cameraPreview').srcObject = stream; await $('cameraPreview').play();
      if (attempt !== cameraAttempt) return;
      $('cameraPreview').hidden = false; $('cameraPlaceholder').hidden = true;
      $('capturePhoto').hidden = false; $('stopCamera').hidden = false;
      $('cameraStatus').textContent = 'Preview only — nothing is sent. Stand safely on dry land, then capture one photo.';
    } catch { if (attempt === cameraAttempt) { stopCamera(); $('cameraStatus').textContent = 'Camera could not start. Check browser permission, choose a photo, or try the example drawing.'; } }
    finally { $('startCamera').disabled = busy; }
  });
  $('stopCamera').addEventListener('click', () => { stopCamera(); $('cameraStatus').textContent = 'Camera stopped. Choose a photo or start it again.'; });
  $('capturePhoto').addEventListener('click', () => {
    try { setPhoto(resizeImage($('cameraPreview')), 'Photo captured. The camera is now off. Review it before asking AI.'); }
    catch (error) { $('cameraStatus').textContent = error.message; }
  });
  $('photoUpload').addEventListener('change', async event => {
    const file = event.target.files[0]; if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 10000000) { $('cameraStatus').textContent = 'Choose a JPEG, PNG, or WebP photo smaller than 10 MB.'; return; }
    stopCamera(); const attempt = ++photoAttempt; const url = URL.createObjectURL(file);
    try { const image = await loadImage(url); if (attempt === photoAttempt) setPhoto(resizeImage(image), 'Photo ready. Review it before asking AI.'); }
    catch (error) { $('cameraStatus').textContent = error.message; }
    finally { URL.revokeObjectURL(url); event.target.value = ''; }
  });
  $('useDemo').addEventListener('click', async () => {
    stopCamera(); const attempt = ++photoAttempt;
    try { const image = await loadImage('sample-posture.svg'); if (attempt === photoAttempt) setPhoto(resizeImage(image), 'Example drawing loaded — this is not a real swimmer. AI will explain what it can see in the illustration.'); }
    catch (error) { $('cameraStatus').textContent = error.message; }
  });
  $('removePhoto').addEventListener('click', clearPhoto);
  window.addEventListener('pagehide', () => { stopCamera(); imageData = null; });

  async function askAI(mode) {
    if (busy) return;
    const posture = mode === 'posture';
    const status = $(posture ? 'postureStatus' : 'askStatus');
    const button = $(posture ? 'analyzePosture' : 'askButton');
    const output = $(posture ? 'postureAnswer' : 'answerText');
    const box = $(posture ? 'postureAnswerBox' : 'answerBox');
    if (!$('swimmerLevel').value) { status.textContent = 'Choose your swimming level in the posture check first.'; return; }
    if (posture && !imageData) { status.textContent = 'Capture or choose a photo, or try the example drawing first.'; return; }
    if (!$(posture ? 'postureThought' : 'thoughtFirst').checked) { status.textContent = 'Think first, then check the box.'; return; }
    if (posture && !$('imageConsent').checked) { status.textContent = 'Review the photo and agree to send it before asking AI.'; return; }
    const question = posture ? 'Please give one cautious starting idea about the visible swimming body position, suitable for my level. If this is a drawing, explain its limits.' : $('question').value.trim();
    if (!question) { status.textContent = 'Type a swimming question first.'; return; }
    busy = true; status.textContent = 'Thinking…'; box.hidden = true;
    const original = button.textContent; button.textContent = 'Thinking…';
    const controls = ['analyzePosture', 'askButton', 'startCamera', 'useDemo', 'capturePhoto', 'photoUpload', 'removePhoto', 'resetProgress', 'swimmerLevel', 'reflection'];
    controls.forEach(id => $(id).disabled = true);
    try {
      const response = await fetch('/api/coach', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ question, level: $('swimmerLevel').value, postureDescription: $('reflection').value.trim(), thoughtFirst: true, mode, ...(posture ? { image: imageData, imageConsent: true } : {}) }), signal: AbortSignal.timeout(85000) });
      let data; try { data = await response.json(); } catch { throw new Error('I cannot answer right now. Check your internet connection and try again.'); }
      if (!response.ok) throw new Error(typeof data.error === 'object' ? data.error.message : data.error || 'Check your internet connection and try again.');
      if (!data.answer) throw new Error('I could not find an answer. Try a shorter swimming question.');
      output.textContent = data.answer; box.hidden = false; status.textContent = 'Answer ready. Check this idea with your coach.';
      if (posture) saved(store.addCheck(data.answer));
      saved(store.write({ questionsAsked: store.read().questionsAsked + 1 }));
    } catch (error) { status.textContent = error.name === 'TimeoutError' || error.name === 'TypeError' ? 'I cannot answer right now. Check your internet connection and try again.' : error.message; }
    finally { busy = false; button.textContent = original; controls.forEach(id => $(id).disabled = false); }
  }
  $('analyzePosture').addEventListener('click', () => askAI('posture'));
  $('askButton').addEventListener('click', () => askAI('question'));

  lessons.forEach(lesson => {
    const card = document.createElement('article'); card.className = 'lesson-card';
    const art = document.createElement('div'); art.className = `lesson-art art-${lesson.color}`; art.textContent = '▶'; art.setAttribute('aria-hidden', 'true');
    const body = document.createElement('div'); body.className = 'lesson-body';
    const tag = document.createElement('p'); tag.className = 'tag'; tag.textContent = lesson.tag;
    const title = document.createElement('h3'); title.textContent = lesson.title;
    const author = document.createElement('p'); author.textContent = `${lesson.author} · Watch with your coach`;
    const watch = document.createElement('button'); watch.className = 'secondary-button'; watch.dataset.lesson = lesson.id;
    watch.addEventListener('click', () => {
      activeLesson = lesson; $('videoTitle').textContent = lesson.title; $('lessonIdea').textContent = lesson.idea;
      const frame = document.createElement('iframe'); frame.title = lesson.title; frame.src = `https://www.youtube-nocookie.com/embed/${lesson.video}`;
      frame.allow = 'encrypted-media; picture-in-picture'; frame.allowFullscreen = true; frame.referrerPolicy = 'strict-origin-when-cross-origin';
      $('videoFrame').replaceChildren(frame); $('videoLink').href = `https://www.youtube.com/watch?v=${lesson.video}`;
      $('videoPanel').hidden = false; $('markLesson').textContent = store.read().completedLessons.includes(lesson.id) ? 'Lesson marked watched' : 'Mark lesson watched';
      $('videoPanel').scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
    body.append(tag, title, author, watch); card.append(art, body); $('lessonGrid').append(card);
  });
  $('markLesson').addEventListener('click', () => {
    if (!activeLesson) return;
    saved(store.write({ completedLessons: [...new Set([...store.read().completedLessons, activeLesson.id])] }));
    $('markLesson').textContent = 'Lesson marked watched';
  });
  $('closeVideo').addEventListener('click', () => { $('videoFrame').replaceChildren(); $('videoPanel').hidden = true; });
  $('resetProgress').addEventListener('click', () => {
    if (confirm('Clear the notes, level, and progress saved on this computer?')) {
      if (store.reset()) location.reload(); else $('saveStatus').textContent = 'This browser could not clear saved progress.';
    }
  });
  renderProgress();
})();
