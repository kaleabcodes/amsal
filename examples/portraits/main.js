import { asPortrait, personImageUrl, personFromId, renderPersonSvg } from 'amsal-avatars';
import { getPerson } from 'amsal-avatars/examples';
import { mountPerson } from 'amsal-avatars/dom';

const team = document.querySelector('#team');
for (const [accountId, name] of [['u-07', 'Hirut'], ['u-12', 'Dawit'], ['u-19', 'Bontu']]) {
  const member = document.createElement('li');
  const icon = new Image(48, 48);
  icon.alt = '';
  icon.src = personImageUrl(asPortrait(personFromId(accountId, name)));
  member.append(icon, document.createTextNode(name));
  team.append(member);
}

const hero = mountPerson(document.querySelector('#save-face'), { definition: asPortrait(getPerson('hirut')) });
const form = document.querySelector('form');
form.addEventListener('input', () => {
  if (!form.querySelector('button').disabled) showState('idle');
});
function showState(state) {
  hero.update({state});
  document.querySelector('#status').textContent = state;
}
form.addEventListener('submit', async event => {
  event.preventDefault();
  const submit = form.querySelector('button');
  submit.disabled = true;
  showState('working');
  try {
    await new Promise(resolve => setTimeout(resolve, 400));
    if (document.querySelector('#offline').checked) throw new Error('Offline');
    localStorage.setItem('amsal-example-name', form.querySelector('[required]').value);
    showState('done');
  } catch {
    showState('blocked');
  } finally {
    submit.disabled = false;
  }
});

const castIds = ['hirut','dawit','bontu','tesfaye'];
function matched(person) {
  return { ...person, skin: '#976448', hair: { style: 'none', color: '#382c29' }, accessories: [],
    face: { ...person.face, facialHair: 'none', freckles: false }, outfit: {style: 'tee', color: '#66776b'} };
}
function drawStudies() {
  const studies = document.querySelector('#studies');
  studies.replaceChildren();
  for (const id of castIds) {
    const person = asPortrait(getPerson(id));
    const definition = document.querySelector('#neutral').checked ? matched(person) : person;
    const card = document.createElement('figure');
    card.style.width = '144px';
    card.innerHTML = renderPersonSvg(definition, { yaw: document.querySelector('#angle').checked ? .55 : 0, reducedMotion: true, idPrefix: id + '-' });
    const caption = document.createElement('figcaption');
    caption.textContent = person.name;
    card.append(caption);
    studies.append(card);
  }
}
drawStudies();
for (const id of ['#neutral','#angle']) document.querySelector(id).onchange = drawStudies;

document.querySelector('#start-trial').onclick = () => {
  const trial = document.querySelector('#trial');
  trial.replaceChildren();
  const score = document.querySelector('#score');
  score.textContent = '';
  const order = [...castIds];
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  const answers = new Map();
  order.forEach((id, i) => {
    const item = document.createElement('figure');
    item.style.width = '144px';
    item.innerHTML = renderPersonSvg(matched(asPortrait(getPerson(id))), { yaw: .55, mood: 'happy', reducedMotion: true, idPrefix: 'trial-' + i });
    const choice = document.createElement('select');
    choice.setAttribute('aria-label', 'Identify face ' + (i + 1));
    choice.add(new Option('Choose name', ''));
    castIds.forEach(key => choice.add(new Option(getPerson(key).name, key)));
    choice.onchange = () => {
      answers.set(id, choice.value);
      if ([...answers.values()].filter(Boolean).length === order.length) {
        const errors = [...answers].filter(([person, guess]) => person !== guess);
        score.textContent = (order.length - errors.length) + '/4 correct. ' +
          errors.map(([person, guess]) => getPerson(person).name + ' was matched to ' + getPerson(guess).name + '.').join(' ');
        trial.querySelectorAll('select').forEach(select => { select.disabled = true; });
      }
    };
    item.append(choice);
    trial.append(item);
  });
};

// This finite study samples the renderer's normal blink and keeps both people in the same lighting.
const studyCast = ['hirut','bontu'].map(id => matched(asPortrait(getPerson(id))));
const motionHost = document.querySelector('#motion-study');
const studyFrames = studyCast.map(person => {
  const figure = document.createElement('figure');
  figure.style.width = '96px';
  const art = document.createElement('div');
  const caption = document.createElement('figcaption');
  caption.textContent = person.name;
  figure.append(art, caption);
  motionHost.append(figure);
  return {person, art};
});
function drawTurn(seconds) {
  const yaw = .55 * Math.sin(Math.PI * seconds / 4.2);
  studyFrames.forEach(({person,art}) => {
    art.innerHTML = renderPersonSvg(person, { time: seconds, yaw, idPrefix: 'study-' + person.id });
  });
}
drawTurn(0);
let turnFrame = 0;
const turnButton = document.querySelector('#turn-study');
turnButton.onclick = () => {
  if (turnFrame) {
    cancelAnimationFrame(turnFrame);
    turnFrame = 0;
    turnButton.textContent = 'Play turn and blink';
    return;
  }
  turnButton.textContent = 'Pause turn and blink';
  const start = performance.now();
  let last = -1;
  function draw(now) {
    const time = Math.min(4.2, (now-start)/1000);
    if (time-last >= 1/24 || time === 4.2) { drawTurn(time); last = time; }
    turnFrame = time < 4.2 ? requestAnimationFrame(draw) : 0;
    if (!turnFrame) turnButton.textContent = 'Play turn and blink';
  }
  turnFrame = requestAnimationFrame(draw);
};
