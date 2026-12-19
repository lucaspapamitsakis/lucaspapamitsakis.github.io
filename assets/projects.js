// The comparison panels stay readable side by side in the markup without JS.
for (const figure of document.querySelectorAll('.comparison')) {
  const panels = [...figure.querySelectorAll('.panel')];
  const options = figure.querySelector('.options');
  const buttons = [...options.querySelectorAll('button')];
  const show = index => {
    buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === index)));
    panels.forEach((panel, i) => { panel.hidden = i !== index; });
  };
  buttons.forEach((button, index) => button.addEventListener('click', () => show(index)));
  show(0);
  options.hidden = false;
  figure.classList.add('ready');
}

const trial = document.querySelector('#trial');
if (trial) {
  // Conditional on 23 wins, allocate 26 of 52 outcomes to backspin without
  // replacement under the sharp null. Each remaining outcome goes to topspin.
  const histogram = trial.querySelector('.histogram');
  const result = trial.querySelector('output');
  const frequencies = Array(24).fill(0);
  let total = 0, extreme = 0;

  function simulate() {
    for (let i = 0; i < 1000; i++) {
      let wins = 0;
      for (let draw = 0; draw < 26; draw++) {
        if (Math.random() < (23 - wins) / (52 - draw)) wins++;
      }
      frequencies[wins]++;
      total++;
      if (Math.abs(2 * wins - 23) >= 5) extreme++;
    }
    const peak = Math.max(...frequencies);
    histogram.replaceChildren(...frequencies.map((frequency, wins) => {
      const bar = document.createElement('i');
      const difference = 2 * wins - 23;
      if (Math.abs(difference) >= 5) bar.classList.add('tail');
      bar.style.height = (100 * frequency / peak) + '%';
      bar.title = difference + ' points, ' + frequency + ' shuffles';
      return bar;
    }));
    result.textContent = extreme.toLocaleString('en-US') + ' of ' + total.toLocaleString('en-US')
      + ' shuffles (' + (100 * extreme / total).toFixed(1) + '%) produced a gap of five points or more in either direction.';
    trial.querySelector('#shuffle').textContent = 'Run 1,000 more';
  }
  trial.querySelector('#shuffle').addEventListener('click', simulate);
  trial.querySelector('#clear').addEventListener('click', () => {
    total = extreme = 0;
    frequencies.fill(0);
    histogram.replaceChildren();
    result.textContent = 'Shuffle the serve labels to test the five-point gap.';
    trial.querySelector('#shuffle').textContent = 'Run 1,000 shuffles';
  });
  trial.hidden = false;
  simulate();
}

const workout = document.querySelector('#workout');
if (workout) {
  const input = workout.querySelector('input');
  const output = workout.querySelector('output');
  const rows = [...workout.querySelectorAll('tbody tr')];
  function replay() {
    const logged = [10, Number(input.value), 11, 12, 13];
    let target = logged[0], streak = 0;
    rows.forEach((row, i) => {
      const success = logged[i] >= target;
      streak = success ? streak + 1 : 0;
      row.cells[1].textContent = logged[i];
      row.cells[2].textContent = target;
      row.cells[3].textContent = streak === 3 ? 'Raised' : streak + ' / 3';
      row.classList.toggle('raised', streak === 3);
      if (streak === 3) {
        streak = 0;
        target += 2;
      }
    });
    workout.querySelector('.reps').textContent = input.value + ' reps';
    output.textContent = 'Next target is ' + target + ' reps. Current streak is ' + streak + ' of 3.';
  }
  input.addEventListener('input', replay);
  workout.hidden = false;
  replay();
}
